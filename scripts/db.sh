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
            echo "--- Stopping PostgreSQL container ---"
            run_docker compose down
            echo "--- Database stopped ---"
        else
            echo "--- Database is already stopped ---"
        fi
        ;;
    restart)
        resolve_docker
        echo "--- Restarting PostgreSQL container ---"
        run_docker compose down
        ensure_envs false
        run_docker compose up -d --wait
        echo "--- Database restarted ---"
        ;;
    status)
        run_docker compose ps
        ;;
    logs)
        run_docker compose logs -f db
        ;;
    reset)
        resolve_docker
        echo "--- Recreating database (volume removed) ---"
        run_docker compose down -v
        ensure_envs false
        run_docker compose up -d --wait
        echo "--- Database recreated from scratch ---"
        ;;
    *)
        echo "Usage: ./controller.sh db {start|stop|restart|status|logs|reset}"
        exit 1
        ;;
esac
