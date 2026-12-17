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
        if is_db_running; then
            echo "--- Parando container PostgreSQL ---"
            docker compose down
            echo "--- Banco de dados parado ---"
        else
            echo "--- Banco de dados já está parado ---"
        fi
        ;;
    restart)
        echo "--- Reiniciando container PostgreSQL ---"
        docker compose down
        ensure_envs false
        docker compose up -d --wait
        echo "--- Banco de dados reiniciado ---"
        ;;
    status)
        docker compose ps
        ;;
    logs)
        docker compose logs -f db
        ;;
    reset)
        echo "--- Recriando banco de dados (volume removido) ---"
        docker compose down -v
        ensure_envs false
        docker compose up -d --wait
        echo "--- Banco de dados recriado do zero ---"
        ;;
    *)
        echo "Uso: ./controller.sh db {start|stop|restart|status|logs|reset}"
        exit 1
        ;;
esac
