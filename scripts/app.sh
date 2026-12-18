#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

load_mise
ensure_envs false
APP_PORT="$(get_app_port)"
check_port_free "app" "$APP_PORT"
ensure_app_deps

echo "--- Starting Frontend (:${APP_PORT}) ---"
cd "$ROOT_DIR/app"
exec pnpm run dev
