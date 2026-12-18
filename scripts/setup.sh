#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

cd "$ROOT_DIR"

echo "=== School Secretary Setup ==="

if command -v mise >/dev/null 2>&1; then
    echo "--- Installing runtimes via mise ---"
    mise install
fi

load_mise

echo "--- Checking .env files ---"
ensure_envs false

echo "--- Syncing Backend dependencies (uv) ---"
(cd "$ROOT_DIR/api" && uv sync --locked)

echo "--- Installing Frontend dependencies (pnpm) ---"
(cd "$ROOT_DIR/app" && pnpm install --frozen-lockfile)

ensure_db

echo "--- Applying Django migrations ---"
(cd "$ROOT_DIR/api" && uv run python manage.py makemigrations && uv run python manage.py migrate)
ensure_dev_root

echo ""
echo "Setup complete! Run './controller.sh start' to start the application."
