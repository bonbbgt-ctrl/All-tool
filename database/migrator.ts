import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { closeDatabasePool, type DatabaseAdapter, type DbClientLike, getPool, isDatabaseConfigured } from './client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_MIGRATIONS_DIR = path.resolve(__dirname, 'migrations');

export interface MigrationResult {
  applied: string[];
  skipped: string[];
  total: number;
}

function sha256(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

function listMigrationFiles(migrationsDir: string): string[] {
  return fs
    .readdirSync(migrationsDir)
    .filter((file) => /^\d+_.+\.sql$/.test(file))
    .sort((a, b) => a.localeCompare(b));
}

async function ensureMigrationsTable(client: DbClientLike): Promise<void> {
  await client.query(`
    CREATE TABLE IF NOT EXISTS public.schema_migrations (
      version VARCHAR(120) PRIMARY KEY,
      filename VARCHAR(255) NOT NULL UNIQUE,
      checksum CHAR(64) NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

async function executeSqlScript(
  client: DbClientLike,
  sql: string,
  adapter?: DatabaseAdapter,
): Promise<void> {
  if (adapter?.exec) {
    await adapter.exec(sql);
    return;
  }
  await client.query(sql);
}

/**
 * Runs all pending SQL migrations in deterministic filename order.
 * Safe to execute repeatedly (idempotent via schema_migrations table).
 */
export async function runMigrations(
  options: {
    migrationsDir?: string;
    adapter?: DatabaseAdapter;
  } = {},
): Promise<MigrationResult> {
  const migrationsDir = options.migrationsDir ?? DEFAULT_MIGRATIONS_DIR;
  const files = listMigrationFiles(migrationsDir);
  const applied: string[] = [];
  const skipped: string[] = [];

  if (options.adapter) {
    await ensureMigrationsTable(options.adapter);
    const existingRes = await options.adapter.query<{ version: string; checksum: string }>(
      'SELECT version, checksum FROM public.schema_migrations ORDER BY version ASC',
    );
    const existing = new Map(existingRes.rows.map((r) => [r.version, r.checksum.trim()]));

    for (const filename of files) {
      const version = filename.replace(/\.sql$/, '');
      const fullPath = path.join(migrationsDir, filename);
      const sql = fs.readFileSync(fullPath, 'utf8');
      const checksum = sha256(sql);

      if (existing.has(version)) {
        skipped.push(filename);
        continue;
      }

      await options.adapter.withTransaction(async (tx) => {
        await executeSqlScript(tx, sql, options.adapter);
        await tx.query(
          `INSERT INTO public.schema_migrations (version, filename, checksum)
           VALUES ($1, $2, $3)
           ON CONFLICT (version) DO NOTHING`,
          [version, filename, checksum],
        );
      });
      applied.push(filename);
    }

    return { applied, skipped, total: files.length };
  }

  if (!isDatabaseConfigured()) {
    throw new Error('DATABASE_URL is not configured. Set DATABASE_URL before running migrations.');
  }

  const pool = getPool();
  const bootstrapClient = await pool.connect();
  try {
    await ensureMigrationsTable(bootstrapClient);
    const existingRes = await bootstrapClient.query<{ version: string; checksum: string }>(
      'SELECT version, checksum FROM public.schema_migrations ORDER BY version ASC',
    );
    const existing = new Map(existingRes.rows.map((r) => [r.version, r.checksum.trim()]));

    for (const filename of files) {
      const version = filename.replace(/\.sql$/, '');
      const fullPath = path.join(migrationsDir, filename);
      const sql = fs.readFileSync(fullPath, 'utf8');
      const checksum = sha256(sql);

      if (existing.has(version)) {
        skipped.push(filename);
        continue;
      }

      await bootstrapClient.query('BEGIN');
      try {
        await bootstrapClient.query(sql);
        await bootstrapClient.query(
          `INSERT INTO public.schema_migrations (version, filename, checksum)
           VALUES ($1, $2, $3)
           ON CONFLICT (version) DO NOTHING`,
          [version, filename, checksum],
        );
        await bootstrapClient.query('COMMIT');
        applied.push(filename);
      } catch (err) {
        await bootstrapClient.query('ROLLBACK');
        throw err;
      }
    }

    return { applied, skipped, total: files.length };
  } finally {
    bootstrapClient.release();
  }
}

const isDirectCli =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectCli) {
  runMigrations()
    .then((res) => {
      console.log(
        JSON.stringify({
          level: 'info',
          message: 'migrations_completed',
          applied: res.applied,
          skipped: res.skipped,
          total: res.total,
        }),
      );
      return closeDatabasePool();
    })
    .catch(async (err) => {
      console.error(
        JSON.stringify({
          level: 'error',
          message: 'migrations_failed',
          error: err instanceof Error ? err.message : 'Unknown migration error',
        }),
      );
      await closeDatabasePool();
      process.exit(1);
    });
}
