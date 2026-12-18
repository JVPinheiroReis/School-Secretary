#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

APP_PORT="$(get_app_port)"

echo "--- Stopping development servers ---"
stop_port "api" 8000
stop_port "app" "$APP_PORT"

if [ -f "$ROOT_DIR/app/.next/dev/lock" ] && ! is_port_open "$APP_PORT"; then
    rm -f "$ROOT_DIR/app/.next/dev/lock"
fi

if [ "${1:-}" = "--all" ] || [ "${1:-}" = "--db" ]; then
    bash "$SCRIPT_DIR/db.sh" stop
else
    echo "(Database kept running. Run './controller.sh stop --all' or './controller.sh db stop' to stop it.)"
fi
