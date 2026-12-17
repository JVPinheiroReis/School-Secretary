#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

load_mise
ensure_envs false

APP_PORT="$(get_app_port)"
check_port_free "api" 8000
check_port_free "app" "$APP_PORT"

ensure_db
ensure_api_deps
ensure_app_deps

echo "--- Aplicando migrações pendentes ---"
(cd "$ROOT_DIR/api" && uv run python manage.py makemigrations && uv run python manage.py migrate)
ensure_dev_root

API_PID=""
APP_PID=""

cleanup() {
    trap - INT TERM EXIT
    echo ""
    echo "--- Encerrando servidores de desenvolvimento (o banco PostgreSQL continua rodando) ---"
    if [ -n "$API_PID" ]; then
        pkill -P "$API_PID" 2>/dev/null || true
        kill "$API_PID" 2>/dev/null || true
    fi
    if [ -n "$APP_PID" ]; then
        pkill -P "$APP_PID" 2>/dev/null || true
        kill "$APP_PID" 2>/dev/null || true
    fi
    wait 2>/dev/null || true
}

trap cleanup INT TERM EXIT

DEV_ROOT_EMAIL="$(get_env_value "$ROOT_DIR/api/.env" "DEV_ROOT_EMAIL" "root@colegioexemplo.edu.br")"
DEV_ROOT_PASSWORD="$(get_env_value "$ROOT_DIR/api/.env" "DEV_ROOT_PASSWORD" "root123")"

echo ""
echo "=== Iniciando School Secretary ==="
echo "  Frontend : http://localhost:${APP_PORT}"
echo "  Backend  : http://localhost:8000"
echo "  Admin    : http://localhost:8000/admin/"
echo "  Root dev : ${DEV_ROOT_EMAIL} / ${DEV_ROOT_PASSWORD}"
echo "  (Pressione Ctrl+C para encerrar API e Frontend; use './controller.sh db stop' para parar o banco)"
echo ""

(cd "$ROOT_DIR/api" && uv run python manage.py runserver 8000 2>&1 | sed -u 's/^/[api] /') &
API_PID=$!

(cd "$ROOT_DIR/app" && pnpm run dev 2>&1 | sed -u 's/^/[app] /') &
APP_PID=$!

wait "$API_PID" "$APP_PID"
