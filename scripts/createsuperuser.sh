#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"

cd "$SCRIPT_DIR/../api"

if command -v mise >/dev/null 2>&1; then
    eval "$(mise env -s bash)"
fi

uv run python manage.py createsuperuser

echo "User created"
