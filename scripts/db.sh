#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

ACTION="${1:-start}"

cd "$ROOT_DIR"

case "$ACTION" in
    start)
        ensure_db
        ;;
    stop)
        resolve_docker
        if is_db_running; then
            echo "--- Parando container PostgreSQL ---"
            run_docker compose down
            echo "--- Banco de dados parado ---"
        else
            echo "--- Banco de dados já está parado ---"
        fi
        ;;
    restart)
        resolve_docker
        echo "--- Reiniciando container PostgreSQL ---"
        run_docker compose down
        ensure_envs false
        run_docker compose up -d --wait
        echo "--- Banco de dados reiniciado ---"
        ;;
    status)
        run_docker compose ps
        ;;
    logs)
        run_docker compose logs -f db
        ;;
    reset)
        resolve_docker
        echo "--- Recriando banco de dados (volume removido) ---"
        run_docker compose down -v
        ensure_envs false
        run_docker compose up -d --wait
        echo "--- Banco de dados recriado do zero ---"
        ;;
    *)
        echo "Uso: ./controller.sh db {start|stop|restart|status|logs|reset}"
        exit 1
        ;;
esac
