#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

load_mise
ensure_envs false
ensure_api_deps
ensure_app_deps

E2E_API_PORT="${E2E_API_PORT:-8001}"
E2E_APP_PORT="${E2E_APP_PORT:-3001}"

check_port_free "E2E API" "$E2E_API_PORT"
check_port_free "E2E App" "$E2E_APP_PORT"

E2E_DB_PATH="$(mktemp /tmp/school-secretary-e2e-XXXXXX.sqlite3)"
API_LOG="$(mktemp /tmp/school-secretary-e2e-api-XXXXXX.log)"
APP_LOG="$(mktemp /tmp/school-secretary-e2e-app-XXXXXX.log)"
API_PID=""
APP_PID=""

cleanup() {
    local exit_code=$?
    if [ -n "$APP_PID" ] && kill -0 "$APP_PID" 2>/dev/null; then
        kill "$APP_PID" 2>/dev/null || true
        wait "$APP_PID" 2>/dev/null || true
    fi
    if [ -n "$API_PID" ] && kill -0 "$API_PID" 2>/dev/null; then
        kill "$API_PID" 2>/dev/null || true
        wait "$API_PID" 2>/dev/null || true
    fi
    if [ "$exit_code" -ne 0 ]; then
        echo ""
        echo "--- Logs da API E2E ($API_LOG) ---"
        tail -n 60 "$API_LOG" 2>/dev/null || true
        echo "--- Logs do App E2E ($APP_LOG) ---"
        tail -n 60 "$APP_LOG" 2>/dev/null || true
    fi
    rm -f "$E2E_DB_PATH" "${E2E_DB_PATH}-journal" "${E2E_DB_PATH}-wal" "${E2E_DB_PATH}-shm" "$API_LOG" "$APP_LOG"
    rm -rf "$ROOT_DIR/app/.next-e2e"
    exit "$exit_code"
}
trap cleanup EXIT INT TERM

wait_for_url() {
    local name="$1"
    local url="$2"
    local pid="$3"
    local max_attempts=120
    local attempt=0

    while [ "$attempt" -lt "$max_attempts" ]; do
        if ! kill -0 "$pid" 2>/dev/null; then
            echo "Erro: $name encerrou inesperadamente antes de responder em $url." >&2
            return 1
        fi
        if (
            cd "$ROOT_DIR/api" && uv run python -c "
import sys, urllib.request
try:
    with urllib.request.urlopen('$url', timeout=2) as r:
        sys.exit(0 if r.status < 400 else 1)
except Exception:
    sys.exit(1)
"
        ) >/dev/null 2>&1; then
            return 0
        fi
        sleep 0.5
        attempt=$((attempt + 1))
    done

    echo "Erro: tempo esgotado aguardando $name em $url." >&2
    return 1
}

echo "--- Preparando banco SQLite temporário para E2E ($E2E_DB_PATH) ---"
(
    cd "$ROOT_DIR/api"
    E2E_DB_PATH="$E2E_DB_PATH" DJANGO_SETTINGS_MODULE=School-Secretary.e2e_settings \
        uv run python manage.py migrate --noinput >/dev/null
    E2E_DB_PATH="$E2E_DB_PATH" DJANGO_SETTINGS_MODULE=School-Secretary.e2e_settings \
        uv run python manage.py seed_dev_data >/dev/null
)

echo "--- Iniciando API E2E em http://127.0.0.1:${E2E_API_PORT} ---"
(
    cd "$ROOT_DIR/api"
    E2E_DB_PATH="$E2E_DB_PATH" DJANGO_SETTINGS_MODULE=School-Secretary.e2e_settings \
        exec uv run python manage.py runserver "127.0.0.1:${E2E_API_PORT}" --noreload
) >"$API_LOG" 2>&1 &
API_PID=$!

echo "--- Iniciando App E2E em http://127.0.0.1:${E2E_APP_PORT} ---"
(
    cd "$ROOT_DIR/app"
    PORT="$E2E_APP_PORT" \
    NEXT_DIST_DIR=".next-e2e" \
    NEXT_PUBLIC_PUBLIC_API_HOST="http://127.0.0.1:${E2E_API_PORT}/" \
    NEXT_PUBLIC_PRIVATE_API_HOST="http://127.0.0.1:${E2E_API_PORT}/" \
    NEXT_PUBLIC_USE_MOCKS="false" \
        exec pnpm exec next dev --hostname 127.0.0.1 --port "$E2E_APP_PORT"
) >"$APP_LOG" 2>&1 &
APP_PID=$!

wait_for_url "API E2E" "http://127.0.0.1:${E2E_API_PORT}/admin/login/" "$API_PID"
wait_for_url "App E2E" "http://127.0.0.1:${E2E_APP_PORT}/healthcheck" "$APP_PID"

echo "--- Executando testes E2E com Playwright ---"
(
    cd "$ROOT_DIR/app"
    PLAYWRIGHT_BASE_URL="http://127.0.0.1:${E2E_APP_PORT}" \
    PLAYWRIGHT_API_URL="http://127.0.0.1:${E2E_API_PORT}" \
        pnpm run test:e2e -- "$@"
)

echo "--- Testes E2E finalizados com sucesso! ---"
