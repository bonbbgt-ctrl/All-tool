#!/usr/bin/env bash
set -euo pipefail

# Initializes isolated test databases and a least-privilege application role.
# Runs automatically once when the PostgreSQL Docker volume is first created.

APP_USER="${TOOLNOVA_APP_USER:-toolnova_app}"
APP_PASS="${TOOLNOVA_APP_PASSWORD:?TOOLNOVA_APP_PASSWORD must be set}"

psql -v ON_ERROR_STOP=1 --username "${POSTGRES_USER}" --dbname postgres \
  -v app_user="${APP_USER}" \
  -v app_pass="${APP_PASS}" <<'EOSQL'
SELECT format('CREATE ROLE %I LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT', :'app_user', :'app_pass')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'app_user')\gexec

SELECT 'CREATE DATABASE toolnova_test'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'toolnova_test')\gexec

SELECT 'CREATE DATABASE toolnova_integration_test'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'toolnova_integration_test')\gexec

SELECT 'CREATE DATABASE toolnova_restore_test'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'toolnova_restore_test')\gexec
EOSQL

for db in toolnova_test toolnova_integration_test toolnova_restore_test; do
  psql -v ON_ERROR_STOP=1 --username "${POSTGRES_USER}" --dbname "${db}" \
    -v app_user="${APP_USER}" <<'EOSQL'
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
GRANT CONNECT ON DATABASE current_database() TO :"app_user";
EOSQL
  psql -v ON_ERROR_STOP=1 --username "${POSTGRES_USER}" --dbname "${db}" -c "GRANT USAGE, CREATE ON SCHEMA public TO \"${APP_USER}\";"
  psql -v ON_ERROR_STOP=1 --username "${POSTGRES_USER}" --dbname "${db}" -c "GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO \"${APP_USER}\";"
  psql -v ON_ERROR_STOP=1 --username "${POSTGRES_USER}" --dbname "${db}" -c "GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO \"${APP_USER}\";"
  psql -v ON_ERROR_STOP=1 --username "${POSTGRES_USER}" --dbname "${db}" -c "ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO \"${APP_USER}\";"
  psql -v ON_ERROR_STOP=1 --username "${POSTGRES_USER}" --dbname "${db}" -c "ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO \"${APP_USER}\";"
done
