#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

APP_PORT="$(get_app_port)"

echo "--- Encerrando servidores de desenvolvimento ---"
stop_port "api" 8000
stop_port "app" "$APP_PORT"

if [ -f "$ROOT_DIR/app/.next/dev/lock" ] && ! is_port_open "$APP_PORT"; then
    rm -f "$ROOT_DIR/app/.next/dev/lock"
fi

if [ "${1:-}" = "--all" ] || [ "${1:-}" = "--db" ]; then
    bash "$SCRIPT_DIR/db.sh" stop
else
    echo "(Banco de dados mantido em execução. Use './controller.sh stop --all' ou './controller.sh db stop' para pará-lo.)"
fi
