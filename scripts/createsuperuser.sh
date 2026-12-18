#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

load_mise
ensure_envs false
ensure_db
ensure_api_deps

cd "$ROOT_DIR/api"
uv run python manage.py createsuperuser

echo "Superuser created successfully."
