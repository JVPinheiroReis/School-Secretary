#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

load_mise
ensure_envs false
check_port_free "app" "$(get_app_port)"
ensure_app_deps

echo "--- Iniciando Frontend (:3000) ---"
cd "$ROOT_DIR/app"
exec pnpm run dev
