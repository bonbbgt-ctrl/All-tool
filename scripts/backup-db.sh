#!/usr/bin/env bash
set -euo pipefail

# ToolNova PostgreSQL Backup Script
# Creates an atomic compressed custom-format dump (.dump) + SHA-256 checksum without logging credentials.
# Usage: DATABASE_URL="postgresql://..." BACKUP_DIR="./backups" bash scripts/backup-db.sh

PG_DUMP_BIN="${PG_DUMP_BIN:-pg_dump}"

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo '{"level":"error","message":"DATABASE_URL is not set. Aborting backup."}' >&2
  exit 1
fi

if ! command -v "${PG_DUMP_BIN}" >/dev/null 2>&1 && [[ ! -x "${PG_DUMP_BIN}" ]]; then
  echo '{"level":"error","message":"pg_dump is not installed. Install postgresql-client before running backups."}' >&2
  exit 1
fi

BACKUP_DIR="${BACKUP_DIR:-./backups}"
KEEP_DAYS="${BACKUP_KEEP_DAYS:-14}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
TARGET_FILE="${BACKUP_DIR}/toolnova_${TIMESTAMP}.dump"
TEMP_FILE="${TARGET_FILE}.tmp"
CHECKSUM_FILE="${TARGET_FILE}.sha256"

cleanup_temp() {
  rm -f "${TEMP_FILE}"
}
trap cleanup_temp EXIT

mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"

umask 077
"${PG_DUMP_BIN}" \
  --format=custom \
  --no-owner \
  --no-privileges \
  --file="${TEMP_FILE}" \
  "${DATABASE_URL}"

if [[ ! -s "${TEMP_FILE}" ]]; then
  echo '{"level":"error","message":"Backup dump file is empty. Aborting."}' >&2
  exit 1
fi

mv -f "${TEMP_FILE}" "${TARGET_FILE}"
chmod 600 "${TARGET_FILE}"

if command -v sha256sum >/dev/null 2>&1; then
  (cd "${BACKUP_DIR}" && sha256sum "$(basename "${TARGET_FILE}")") > "${CHECKSUM_FILE}"
  chmod 600 "${CHECKSUM_FILE}"
fi

# Optional retention cleanup for old backups
if [[ "${KEEP_DAYS}" =~ ^[0-9]+$ ]] && [[ "${KEEP_DAYS}" -gt 0 ]]; then
  find "${BACKUP_DIR}" -maxdepth 1 -type f \( -name "toolnova_*.dump" -o -name "toolnova_*.dump.sha256" \) -mtime +"${KEEP_DAYS}" -delete
fi

SIZE_BYTES="$(wc -c < "${TARGET_FILE}" | tr -d ' ')"
echo "{\"level\":\"info\",\"message\":\"backup_completed\",\"file\":\"${TARGET_FILE}\",\"bytes\":${SIZE_BYTES}}"
