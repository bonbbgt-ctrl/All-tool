import 'dotenv/config';
import {
  closeDatabasePool,
  getDatabaseConfig,
  verifyDatabaseSchema,
} from '../database/client';

const EXPECTED_MIGRATIONS = [
  '001_initial_schema.sql',
  '002_seed_demo_catalog.sql',
  '003_phase2_schema_extensions.sql',
  '004_auth_and_sessions.sql',
  '005_admin_cms_extensions.sql',
];

async function main(): Promise<void> {
  const cfg = getDatabaseConfig();
  if (!cfg.connectionConfigured) {
    console.error(
      JSON.stringify({
        level: 'error',
        message: 'db_verify_not_configured',
        detail: 'DATABASE_URL is not set. Configure Supabase/PostgreSQL DATABASE_URL on the server first.',
        driver: cfg.driver,
        poolMax: cfg.poolMax,
        sslMode: cfg.sslMode,
      }),
    );
    process.exitCode = 1;
    return;
  }

  try {
    const report = await verifyDatabaseSchema();
    const missingMigrations = EXPECTED_MIGRATIONS.filter(
      (m) => !report.appliedMigrations.includes(m),
    );
    const ok =
      report.connected &&
      report.missingTables.length === 0 &&
      missingMigrations.length === 0 &&
      report.transactionCheckPassed;

    console.log(
      JSON.stringify(
        {
          level: ok ? 'info' : 'warn',
          message: ok ? 'db_verify_passed' : 'db_verify_incomplete',
          driver: report.driver,
          poolMax: cfg.poolMax,
          sslMode: cfg.sslMode,
          statementTimeoutMillis: cfg.statementTimeoutMillis,
          postgresVersion: report.postgresVersion,
          appliedMigrations: report.appliedMigrations,
          missingMigrations,
          missingTables: report.missingTables,
          foreignKeysCount: report.foreignKeysCount,
          indexesCount: report.indexesCount,
          uniqueConstraintsCount: report.uniqueConstraintsCount,
          checkConstraintsCount: report.checkConstraintsCount,
          transactionCheckPassed: report.transactionCheckPassed,
        },
        null,
        2,
      ),
    );

    if (!ok) {
      process.exitCode = 1;
    }
  } catch (err) {
    const code = (err as { code?: string } | null)?.code ?? 'DB_VERIFY_ERROR';
    console.error(
      JSON.stringify({
        level: 'error',
        message: 'db_verify_failed',
        errorCode: code,
        detail: 'Failed to connect or inspect PostgreSQL schema (credentials redacted).',
      }),
    );
    process.exitCode = 1;
  } finally {
    await closeDatabasePool();
  }
}

void main();
