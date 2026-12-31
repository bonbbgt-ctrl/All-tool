#!/usr/bin/env bash
set -euo pipefail

# Safe lifecycle manager for ToolNova temporary Docker test environment (PostgreSQL + Mailpit).
# Never touches production databases or source files.

COMPOSE_FILE="docker-compose.test.yml"
ENV_FILE=".env.test"
ACTION="${1:-status}"

require_docker() {
  if ! command -v docker >/dev/null 2>&1; then
    echo '{"level":"error","message":"docker_not_found","detail":"Docker is not installed in this environment. See docs/test-environment.md for alternatives."}' >&2
    exit 1
  fi
}

require_env_file() {
  if [[ ! -f "${ENV_FILE}" ]]; then
    echo '{"level":"error","message":"env_test_missing","detail":"Copy .env.test.example to .env.test and set temporary test passwords first."}' >&2
    exit 1
  fi
}

case "${ACTION}" in
  up)
    require_docker
    require_env_file
    docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" up -d --wait
    ;;
  down)
    require_docker
    require_env_file
    docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" down
    ;;
  restart)
    require_docker
    require_env_file
    docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" restart
    ;;
  status)
    require_docker
    require_env_file
    docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" ps
    ;;
  logs)
    require_docker
    require_env_file
    docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" logs --tail=80
    ;;
  reset)
    require_docker
    require_env_file
    if [[ "${2:-}" != "--confirm-reset" ]]; then
      echo '{"level":"error","message":"confirm_required","detail":"Run: bash scripts/test-env.sh reset --confirm-reset to delete ONLY the temporary test volume."}' >&2
      exit 1
    fi
    docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" down -v
    ;;
  *)
    echo "Usage: bash scripts/test-env.sh {up|down|restart|status|logs|reset --confirm-reset}" >&2
    exit 1
    ;;
esac
