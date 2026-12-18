#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

load_mise
ensure_envs false
check_port_free "api" 8000
ensure_db
ensure_api_deps

echo "--- Applying migrations and starting Backend (:8000) ---"
cd "$ROOT_DIR/api"
uv run python manage.py makemigrations
uv run python manage.py migrate
uv run python manage.py ensure_dev_root
exec uv run python manage.py runserver 8000
