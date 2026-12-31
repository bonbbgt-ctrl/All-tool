#!/usr/bin/env bash
set -euo pipefail

# ToolNova Isolated Backup Restore Verification Script
# SAFETY: NEVER restores into production DATABASE_URL.
# Requires a separate RESTORE_TEST_DATABASE_URL whose database name includes "test" or "restore",
# AND explicit --confirm-test-restore flag.
# Usage:
#   RESTORE_TEST_DATABASE_URL="postgresql://..." \
#   bash scripts/restore-db-test.sh ./backups/toolnova_YYYYMMDDTHHMMSSZ.dump --confirm-test-restore

BACKUP_FILE="${1:-}"
CONFIRM_FLAG="${2:-}"
PG_RESTORE_BIN="${PG_RESTORE_BIN:-pg_restore}"
PSQL_BIN="${PSQL_BIN:-psql}"

if [[ -z "${BACKUP_FILE}" || ! -f "${BACKUP_FILE}" ]]; then
  echo '{"level":"error","message":"Provide a valid backup .dump file path as argument 1."}' >&2
  exit 1
fi

if [[ "${CONFIRM_FLAG}" != "--confirm-test-restore" ]]; then
  echo '{"level":"error","message":"Refusing to run without explicit --confirm-test-restore flag."}' >&2
  exit 1
fi

if [[ -z "${RESTORE_TEST_DATABASE_URL:-}" ]]; then
  echo '{"level":"error","message":"RESTORE_TEST_DATABASE_URL is not set. Point it at an isolated test database."}' >&2
  exit 1
fi

# Guard against restoring into non-test/non-restore DB names or matching DATABASE_URL (normalized host/port/db).
node -e '
const restoreUrl = process.env.RESTORE_TEST_DATABASE_URL || "";
const liveUrl = process.env.DATABASE_URL || "";
function norm(raw) {
  const u = new URL(raw);
  return {
    host: u.hostname.toLowerCase(),
    port: u.port || "5432",
    db: u.pathname.replace(/^\/+/, "").toLowerCase(),
  };
}
const r = norm(restoreUrl);
if (!r.db || !/(test|restore)/i.test(r.db)) {
  console.error(JSON.stringify({
    level: "error",
    message: `ABORTED: target database "${r.db || "(empty)"}" must contain "test" or "restore".`,
  }));
  process.exit(1);
}
if (liveUrl.trim()) {
  const l = norm(liveUrl);
  if (r.host === l.host && r.port === l.port && r.db === l.db) {
    console.error(JSON.stringify({
      level: "error",
      message: "ABORTED: RESTORE_TEST_DATABASE_URL targets the same host/port/database as DATABASE_URL.",
    }));
    process.exit(1);
  }
}
'

if ! command -v "${PG_RESTORE_BIN}" >/dev/null 2>&1 && [[ ! -x "${PG_RESTORE_BIN}" ]]; then
  echo '{"level":"error","message":"pg_restore is not installed. Install postgresql-client to verify restores."}' >&2
  exit 1
fi

CHECKSUM_FILE="${BACKUP_FILE}.sha256"
if [[ -f "${CHECKSUM_FILE}" ]] && command -v sha256sum >/dev/null 2>&1; then
  BACKUP_DIR="$(dirname "${BACKUP_FILE}")"
  (cd "${BACKUP_DIR}" && sha256sum -c "$(basename "${CHECKSUM_FILE}")" >/dev/null)
fi

TMP_LIST=""
cleanup_tmp() {
  if [[ -n "${TMP_LIST}" ]]; then
    rm -f "${TMP_LIST}"
  fi
}
trap cleanup_tmp EXIT

RESTORE_ARGS=(
  --clean
  --if-exists
  --no-owner
  --no-privileges
  --exit-on-error
  "--dbname=${RESTORE_TEST_DATABASE_URL}"
)

# Skip EXTENSION DDL entries by default so least-privilege roles can restore into DBs
# where managed/initdb admin pre-installed extensions such as pgcrypto.
if [[ "${PG_RESTORE_SKIP_EXTENSIONS:-true}" == "true" ]]; then
  TMP_LIST="$(mktemp)"
  "${PG_RESTORE_BIN}" --list "${BACKUP_FILE}" \
    | grep -vE '^[0-9]+; [0-9]+ [0-9]+ (EXTENSION|COMMENT) - (pgcrypto|EXTENSION pgcrypto)\b' > "${TMP_LIST}"
  RESTORE_ARGS+=("--use-list=${TMP_LIST}")
fi

"${PG_RESTORE_BIN}" "${RESTORE_ARGS[@]}" "${BACKUP_FILE}"

TABLE_COUNT="unknown"
if command -v "${PSQL_BIN}" >/dev/null 2>&1 || [[ -x "${PSQL_BIN}" ]]; then
  TABLE_COUNT="$("${PSQL_BIN}" "${RESTORE_TEST_DATABASE_URL}" -Atc "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>/dev/null || echo "unknown")"
fi

echo "{\"level\":\"info\",\"message\":\"restore_test_completed\",\"tables\":${TABLE_COUNT}}"
