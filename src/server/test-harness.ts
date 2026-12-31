import assert from 'node:assert/strict';
import http from 'node:http';
import { PGlite } from '@electric-sql/pglite';
import { Pool, type QueryResultRow } from 'pg';
import {
  type DatabaseAdapter,
  type DatabaseQueryResult,
  type DbClientLike,
  setDatabaseAdapter,
} from '../../database/client';
import { runMigrations } from '../../database/migrator';
import { runSeed } from '../../database/seed';

export type TestDatabaseEngine = 'postgres' | 'pglite-test';

const ISOLATED_ENV_KEYS = [
  'DATABASE_URL',
  'TEST_DATABASE_URL',
  'CORS_ORIGINS',
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_SECURE',
  'SMTP_USER',
  'SMTP_PASS',
  'MAIL_FROM',
  'SESSION_SECRET',
  'PG_SSL_MODE',
  'PG_SSL',
  'APP_URL',
] as const;

export interface IsolatedEnvHandle {
  restore: () => void;
  testDatabaseUrl: string;
}

/**
 * Isolates process.env for an integration test suite.
 * - Explicitly unsets SMTP_* and MAIL_FROM so tests never depend on external shell env vars.
 * - Captures TEST_DATABASE_URL safely while NEVER modifying or resetting DATABASE_URL.
 * - Restores the exact original process.env snapshot in after().
 */
export function isolateTestEnv(overrides: Record<string, string | undefined> = {}): IsolatedEnvHandle {
  const snapshot = new Map<string, string | undefined>();
  for (const key of ISOLATED_ENV_KEYS) {
    snapshot.set(key, process.env[key]);
  }
  for (const key of Object.keys(overrides)) {
    if (!snapshot.has(key)) {
      snapshot.set(key, process.env[key]);
    }
  }

  const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? '';

  // Explicitly clear SMTP vars so tests behave deterministically regardless of shell state.
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_PORT;
  delete process.env.SMTP_SECURE;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;
  delete process.env.MAIL_FROM;

  // Always default to local SSL disabled when running against local test Postgres.
  process.env.PG_SSL_MODE = 'disable';
  process.env.PG_SSL = 'false';

  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  return {
    testDatabaseUrl,
    restore: () => {
      for (const [key, value] of snapshot.entries()) {
        if (value === undefined) {
          delete process.env[key];
        } else {
          process.env[key] = value;
        }
      }
    },
  };
}

function normalizeDbTarget(rawUrl: string): { host: string; port: string; dbName: string } {
  const parsed = new URL(rawUrl);
  const host = parsed.hostname.toLowerCase();
  const port = parsed.port || '5432';
  const dbName = parsed.pathname.replace(/^\/+/, '').toLowerCase();
  return { host, port, dbName };
}

/**
 * Safety guard ensuring destructive test schema resets can ONLY ever target an explicit
 * TEST_DATABASE_URL whose database name contains "test" and never matches DATABASE_URL.
 */
export function assertSafeTestDatabaseUrl(
  testDatabaseUrl: string,
  liveDatabaseUrl?: string,
): { host: string; port: string; dbName: string } {
  const trimmedTest = testDatabaseUrl.trim();
  assert.ok(trimmedTest.length > 0, 'TEST_DATABASE_URL must not be empty');

  const testTarget = normalizeDbTarget(trimmedTest);
  if (!testTarget.dbName || !/test/i.test(testTarget.dbName)) {
    throw new Error(
      `REFUSED_UNSAFE_TEST_DB: TEST_DATABASE_URL database name "${testTarget.dbName || '(empty)'}" must contain "test" before any automated reset.`,
    );
  }

  if (liveDatabaseUrl?.trim()) {
    const liveTarget = normalizeDbTarget(liveDatabaseUrl.trim());
    if (
      testTarget.host === liveTarget.host &&
      testTarget.port === liveTarget.port &&
      testTarget.dbName === liveTarget.dbName
    ) {
      throw new Error(
        `REFUSED_LIVE_DB_TARGET: TEST_DATABASE_URL points to the same database as DATABASE_URL (${testTarget.host}:${testTarget.port}/${testTarget.dbName}).`,
      );
    }
  }

  return testTarget;
}

export function createPgliteAdapter(pg: PGlite): DatabaseAdapter {
  const execQuery = async <T extends QueryResultRow = QueryResultRow>(
    text: string,
    params: readonly unknown[] = [],
  ): Promise<DatabaseQueryResult<T>> => {
    const res = await pg.query<T>(text, params as unknown[]);
    return {
      rows: res.rows,
      rowCount: res.affectedRows ?? res.rows.length,
    };
  };

  return {
    driver: 'pglite-test',
    query: execQuery,
    exec: async (sql: string) => {
      // PGlite supports pgcrypto functions natively in PostgreSQL 16/17 via gen_random_uuid().
      const normalized = sql.replace(
        /CREATE\s+EXTENSION\s+IF\s+NOT\s+EXISTS\s+"?pgcrypto"?\s*;/gi,
        '-- pgcrypto built-in in PG13+',
      );
      await pg.exec(normalized);
    },
    withTransaction: async <T>(fn: (client: DbClientLike) => Promise<T>): Promise<T> => {
      await pg.exec('BEGIN');
      try {
        const result = await fn({ query: execQuery });
        await pg.exec('COMMIT');
        return result;
      } catch (err) {
        await pg.exec('ROLLBACK');
        throw err;
      }
    },
    close: async () => {
      await pg.close();
    },
  };
}

export function createPgPoolAdapter(connectionString: string): DatabaseAdapter {
  const pool = new Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 15_000,
    statement_timeout: 15_000,
  });

  return {
    driver: 'postgres',
    query: async <T extends QueryResultRow = QueryResultRow>(
      text: string,
      params: readonly unknown[] = [],
    ): Promise<DatabaseQueryResult<T>> => {
      const res = await pool.query<T>(text, params as unknown[]);
      return { rows: res.rows, rowCount: res.rowCount };
    },
    withTransaction: async <T>(fn: (client: DbClientLike) => Promise<T>): Promise<T> => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn({
          query: async <R extends QueryResultRow = QueryResultRow>(
            text: string,
            params: readonly unknown[] = [],
          ) => {
            const res = await client.query<R>(text, params as unknown[]);
            return { rows: res.rows, rowCount: res.rowCount };
          },
        });
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    close: async () => {
      await pool.end();
    },
  };
}

export interface TestDatabaseHandle {
  adapter: DatabaseAdapter;
  engine: TestDatabaseEngine;
  dbLabel: string;
  close: () => Promise<void>;
}

/**
 * Opens an isolated, clean, repeatable test database using TEST_DATABASE_URL (real PostgreSQL)
 * when provided, or falls back to an isolated in-memory PGlite instance otherwise.
 * NEVER reads or resets DATABASE_URL.
 */
export async function openCleanTestDatabase(options: {
  suiteName: string;
  testDatabaseUrl?: string;
  liveDatabaseUrl?: string;
  migrate?: boolean;
  seed?: boolean;
}): Promise<TestDatabaseHandle> {
  const targetUrl = (options.testDatabaseUrl ?? process.env.TEST_DATABASE_URL ?? '').trim();
  const liveUrl = options.liveDatabaseUrl ?? process.env.DATABASE_URL;

  let adapter: DatabaseAdapter;
  let engine: TestDatabaseEngine;
  let dbLabel: string;

  if (targetUrl) {
    const target = assertSafeTestDatabaseUrl(targetUrl, liveUrl);
    adapter = createPgPoolAdapter(targetUrl);
    engine = 'postgres';
    dbLabel = `postgres://${target.host}:${target.port}/${target.dbName}`;

    // Safe clean reset exclusively on validated TEST_DATABASE_URL.
    await adapter.query('DROP SCHEMA public CASCADE');
    await adapter.query('CREATE SCHEMA public');
    await adapter.query('CREATE EXTENSION IF NOT EXISTS pgcrypto');
  } else {
    const pglite = new PGlite();
    await pglite.waitReady;
    adapter = createPgliteAdapter(pglite);
    engine = 'pglite-test';
    dbLabel = 'pglite://memory';
  }

  setDatabaseAdapter(adapter);

  if (options.migrate) {
    await runMigrations({ adapter });
  }
  if (options.seed) {
    await runSeed({ adapter });
  }

  console.info(
    JSON.stringify({
      level: 'info',
      message: 'test_database_ready',
      suite: options.suiteName,
      engine,
      dbLabel,
    }),
  );

  return {
    adapter,
    engine,
    dbLabel,
    close: async () => {
      setDatabaseAdapter(null);
      await adapter.close();
    },
  };
}

export class CookieJar {
  private readonly cookies = new Map<string, string>();

  updateFromResponse(res: Response): void {
    const setCookies =
      typeof res.headers.getSetCookie === 'function'
        ? res.headers.getSetCookie()
        : res.headers.get('set-cookie')
          ? [res.headers.get('set-cookie')!]
          : [];
    for (const raw of setCookies) {
      const firstPart = raw.split(';')[0] ?? '';
      const eqIdx = firstPart.indexOf('=');
      if (eqIdx <= 0) continue;
      const name = firstPart.slice(0, eqIdx).trim();
      const value = firstPart.slice(eqIdx + 1).trim();
      if (!value || /max-age=0/i.test(raw)) {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, value);
      }
    }
  }

  getHeader(): string {
    return [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
  }

  get(name: string): string | undefined {
    const val = this.cookies.get(name);
    return val ? decodeURIComponent(val) : undefined;
  }

  clone(): CookieJar {
    const copy = new CookieJar();
    for (const [k, v] of this.cookies.entries()) {
      copy.cookies.set(k, v);
    }
    return copy;
  }
}

export async function fetchWithJar(
  baseUrl: string,
  jar: CookieJar,
  path: string,
  options: {
    method?: string;
    body?: unknown;
    csrfToken?: string | null;
    origin?: string;
    headers?: Record<string, string>;
  } = {},
): Promise<{ status: number; json: Record<string, unknown>; headers: Headers }> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    Origin: options.origin ?? 'http://localhost:3000',
    ...(options.headers ?? {}),
  };
  const cookieHeader = jar.getHeader();
  if (cookieHeader) {
    headers.Cookie = cookieHeader;
  }
  if (options.csrfToken) {
    headers['X-CSRF-Token'] = options.csrfToken;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  jar.updateFromResponse(res);
  const json = (await res.json()) as Record<string, unknown>;
  return { status: res.status, json, headers: res.headers };
}

export async function closeHttpServer(server: http.Server): Promise<void> {
  await new Promise<void>((resolve) => server.close(() => resolve()));
}
