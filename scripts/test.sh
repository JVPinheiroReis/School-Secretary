#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"

cd "$SCRIPT_DIR/.."

if command -v mise >/dev/null 2>&1; then
    eval "$(mise env -s bash)"
fi

echo "--- Testing APP ---"
(cd app && npm run test)

echo "--- Testing API ---"
(cd api && uv sync --locked && uv run python manage.py makemigrations --settings=School-Secretary.test_settings && uv run python manage.py test --settings=School-Secretary.test_settings)

echo "--- All tests finished successfully! ---"
