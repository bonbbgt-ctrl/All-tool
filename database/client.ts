import { Pool, type PoolClient, type PoolConfig, type QueryResultRow } from 'pg';

export type DatabaseDriver = 'unconfigured' | 'postgres' | 'supabase' | 'pglite-test';
export type SslMode = 'auto' | 'require' | 'disable';

export interface DatabaseQueryResult<T extends QueryResultRow = QueryResultRow> {
  rows: T[];
  rowCount: number | null;
}

export interface DbClientLike {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: readonly unknown[],
  ): Promise<DatabaseQueryResult<T>>;
}

export interface DatabaseAdapter extends DbClientLike {
  readonly driver: DatabaseDriver;
  withTransaction<T>(fn: (client: DbClientLike) => Promise<T>): Promise<T>;
  exec?(sql: string): Promise<void>;
  close(): Promise<void>;
}

export interface DatabaseConfig {
  driver: DatabaseDriver;
  connectionConfigured: boolean;
  supabaseConfigured: boolean;
  poolMax: number;
  idleTimeoutMillis: number;
  connectionTimeoutMillis: number;
  statementTimeoutMillis: number;
  sslMode: SslMode;
}

export interface DatabaseHealthResult {
  connected: boolean;
  status: 'connected' | 'not_configured' | 'unavailable';
  driver: DatabaseDriver;
  latencyMs: number | null;
  checkedAt: string;
}

export interface DatabaseClientStatus {
  driver: DatabaseDriver;
  ready: boolean;
  configured: boolean;
  mode: 'postgres' | 'supabase' | 'unconfigured' | 'pglite-test';
}

function parsePositiveInt(raw: string | undefined, fallback: number, max: number): number {
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    return fallback;
  }
  return Math.min(Math.floor(value), max);
}

function parseSslMode(raw: string | undefined): SslMode {
  if (raw === 'require' || raw === 'disable') {
    return raw;
  }
  return 'auto';
}

function shouldUseSsl(connectionString: string, sslMode: SslMode): boolean | { rejectUnauthorized: boolean } {
  if (sslMode === 'disable') {
    return false;
  }
  const rejectUnauthorized = process.env.PG_SSL_REJECT_UNAUTHORIZED !== 'false';
  if (sslMode === 'require') {
    return { rejectUnauthorized };
  }
  try {
    const parsed = new URL(connectionString);
    const host = parsed.hostname.toLowerCase();
    const explicitSsl = parsed.searchParams.get('sslmode');
    if (explicitSsl === 'disable') {
      return false;
    }
    if (explicitSsl === 'require' || explicitSsl === 'verify-full' || explicitSsl === 'verify-ca') {
      return { rejectUnauthorized };
    }
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
      return false;
    }
    return { rejectUnauthorized };
  } catch {
    return false;
  }
}

export function getDatabaseConfig(): DatabaseConfig {
  const databaseUrl = process.env.DATABASE_URL?.trim() ?? '';
  const supabaseUrl = process.env.SUPABASE_URL?.trim() ?? '';
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '';

  const connectionConfigured = Boolean(databaseUrl);
  const supabaseConfigured = Boolean(
    (supabaseUrl && supabaseKey) || databaseUrl.includes('supabase.com') || databaseUrl.includes('supabase.co'),
  );

  let driver: DatabaseDriver = 'unconfigured';
  if (connectionConfigured) {
    driver = supabaseConfigured ? 'supabase' : 'postgres';
  }

  return {
    driver,
    connectionConfigured,
    supabaseConfigured,
    poolMax: parsePositiveInt(process.env.PG_POOL_MAX, 10, 50),
    idleTimeoutMillis: parsePositiveInt(process.env.PG_IDLE_TIMEOUT_MS, 30_000, 300_000),
    connectionTimeoutMillis: parsePositiveInt(process.env.PG_CONNECTION_TIMEOUT_MS, 10_000, 60_000),
    statementTimeoutMillis: parsePositiveInt(process.env.PG_STATEMENT_TIMEOUT_MS, 15_000, 120_000),
    sslMode: parseSslMode(process.env.PG_SSL_MODE),
  };
}

let activePool: Pool | null = null;
let overrideAdapter: DatabaseAdapter | null = null;

function createPgPool(connectionString?: string): Pool {
  const url = connectionString?.trim() || process.env.DATABASE_URL?.trim() || '';
  if (!url) {
    throw new Error('DATABASE_NOT_CONFIGURED');
  }

  const cfg = getDatabaseConfig();
  const poolConfig: PoolConfig = {
    connectionString: url,
    max: cfg.poolMax,
    idleTimeoutMillis: cfg.idleTimeoutMillis,
    connectionTimeoutMillis: cfg.connectionTimeoutMillis,
    statement_timeout: cfg.statementTimeoutMillis,
    query_timeout: cfg.statementTimeoutMillis,
    allowExitOnIdle: true,
    ssl: shouldUseSsl(url, cfg.sslMode),
  };

  const pool = new Pool(poolConfig);

  pool.on('error', (err) => {
    // Log sanitized pool error without printing connection strings or credentials.
    console.error(
      JSON.stringify({
        level: 'error',
        timestamp: new Date().toISOString(),
        message: 'postgres_pool_idle_client_error',
        code: (err as { code?: string }).code ?? 'UNKNOWN',
      }),
    );
  });

  return pool;
}

export function getPool(): Pool {
  if (!activePool) {
    activePool = createPgPool();
  }
  return activePool;
}

/**
 * Allows automated integration tests (or dedicated CLI scripts) to inject a real
 * PostgreSQL adapter without mutating global runtime routes.
 */
export function setDatabaseAdapter(adapter: DatabaseAdapter | null): void {
  overrideAdapter = adapter;
}

export function isDatabaseConfigured(): boolean {
  if (overrideAdapter) {
    return true;
  }
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getDatabaseStatus(): DatabaseClientStatus {
  if (overrideAdapter) {
    return {
      driver: overrideAdapter.driver,
      ready: true,
      configured: true,
      mode: overrideAdapter.driver === 'pglite-test' ? 'pglite-test' : 'postgres',
    };
  }
  const cfg = getDatabaseConfig();
  return {
    driver: cfg.driver,
    ready: cfg.connectionConfigured,
    configured: cfg.connectionConfigured,
    mode: cfg.driver === 'supabase' ? 'supabase' : cfg.driver === 'postgres' ? 'postgres' : 'unconfigured',
  };
}

export async function dbQuery<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: readonly unknown[] = [],
): Promise<DatabaseQueryResult<T>> {
  if (overrideAdapter) {
    return overrideAdapter.query<T>(text, params);
  }
  const pool = getPool();
  const result = await pool.query<T>(text, params as unknown[]);
  return { rows: result.rows, rowCount: result.rowCount };
}

export async function withTransaction<T>(fn: (client: DbClientLike) => Promise<T>): Promise<T> {
  if (overrideAdapter) {
    return overrideAdapter.withTransaction(fn);
  }
  const pool = getPool();
  const client: PoolClient = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn({
      query: async <R extends QueryResultRow = QueryResultRow>(
        text: string,
        params: readonly unknown[] = [],
      ): Promise<DatabaseQueryResult<R>> => {
        const res = await client.query<R>(text, params as unknown[]);
        return { rows: res.rows, rowCount: res.rowCount };
      },
    });
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Ignore rollback errors so the original error propagates cleanly.
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function checkDatabaseHealth(): Promise<DatabaseHealthResult> {
  const checkedAt = new Date().toISOString();
  const status = getDatabaseStatus();

  if (!status.configured) {
    return {
      connected: false,
      status: 'not_configured',
      driver: 'unconfigured',
      latencyMs: null,
      checkedAt,
    };
  }

  const startedAt = Date.now();
  try {
    await dbQuery<{ ok: number }>('SELECT 1 AS ok');
    return {
      connected: true,
      status: 'connected',
      driver: status.driver,
      latencyMs: Date.now() - startedAt,
      checkedAt,
    };
  } catch {
    return {
      connected: false,
      status: 'unavailable',
      driver: status.driver,
      latencyMs: Date.now() - startedAt,
      checkedAt,
    };
  }
}

export async function closeDatabasePool(): Promise<void> {
  if (overrideAdapter) {
    await overrideAdapter.close();
    overrideAdapter = null;
  }
  if (activePool) {
    const poolToClose = activePool;
    activePool = null;
    await poolToClose.end();
  }
}

export interface SchemaVerificationReport {
  connected: boolean;
  driver: DatabaseDriver;
  postgresVersion: string | null;
  appliedMigrations: string[];
  missingTables: string[];
  foreignKeysCount: number;
  indexesCount: number;
  uniqueConstraintsCount: number;
  checkConstraintsCount: number;
  transactionCheckPassed: boolean;
}

const REQUIRED_SCHEMA_TABLES = [
  'audit_logs',
  'auth_credentials',
  'auth_tokens',
  'blog_posts',
  'categories',
  'plan_features',
  'plans',
  'profiles',
  'roles',
  'schema_migrations',
  'subscriptions',
  'system_settings',
  'tool_favorites',
  'tool_translations',
  'tool_usage',
  'tools',
  'user_sessions',
];

/**
 * Read-only diagnostic check for real PostgreSQL / Supabase readiness.
 * Never mutates or deletes data; verifies transaction BEGIN/ROLLBACK cleanly.
 */
export async function verifyDatabaseSchema(): Promise<SchemaVerificationReport> {
  const status = getDatabaseStatus();
  if (!status.configured) {
    throw new Error('DATABASE_NOT_CONFIGURED');
  }

  const versionRes = await dbQuery<{ version: string }>('SELECT version() AS version');
  const tablesRes = await dbQuery<{ table_name: string }>(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = 'public'
     ORDER BY table_name ASC`,
  );
  const actualTables = new Set(tablesRes.rows.map((r) => r.table_name));
  const missingTables = REQUIRED_SCHEMA_TABLES.filter((t) => !actualTables.has(t));

  let appliedMigrations: string[] = [];
  if (actualTables.has('schema_migrations')) {
    const migRes = await dbQuery<{ filename: string }>(
      'SELECT filename FROM public.schema_migrations ORDER BY version ASC',
    );
    appliedMigrations = migRes.rows.map((r) => r.filename);
  }

  const [fkRes, idxRes, uqRes, chkRes] = await Promise.all([
    dbQuery<{ cnt: number }>(
      `SELECT COUNT(*)::int AS cnt
       FROM information_schema.table_constraints
       WHERE table_schema = 'public' AND constraint_type = 'FOREIGN KEY'`,
    ),
    dbQuery<{ cnt: number }>(
      `SELECT COUNT(*)::int AS cnt
       FROM pg_indexes
       WHERE schemaname = 'public'`,
    ),
    dbQuery<{ cnt: number }>(
      `SELECT COUNT(*)::int AS cnt
       FROM information_schema.table_constraints
       WHERE table_schema = 'public' AND constraint_type = 'UNIQUE'`,
    ),
    dbQuery<{ cnt: number }>(
      `SELECT COUNT(*)::int AS cnt
       FROM information_schema.table_constraints
       WHERE table_schema = 'public' AND constraint_type = 'CHECK'`,
    ),
  ]);

  let transactionCheckPassed = false;
  await withTransaction(async (tx) => {
    const txRes = await tx.query<{ ok: number }>('SELECT 1 AS ok');
    transactionCheckPassed = Number(txRes.rows[0]?.ok) === 1;
  });

  return {
    connected: true,
    driver: status.driver,
    postgresVersion: versionRes.rows[0]?.version ?? null,
    appliedMigrations,
    missingTables,
    foreignKeysCount: Number(fkRes.rows[0]?.cnt ?? 0),
    indexesCount: Number(idxRes.rows[0]?.cnt ?? 0),
    uniqueConstraintsCount: Number(uqRes.rows[0]?.cnt ?? 0),
    checkConstraintsCount: Number(chkRes.rows[0]?.cnt ?? 0),
    transactionCheckPassed,
  };
}
