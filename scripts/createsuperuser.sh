#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"

cd "$SCRIPT_DIR/../api"

uv run python manage.py createsuperuser

echo "User created"
