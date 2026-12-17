#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

load_mise
ensure_api_deps
ensure_app_deps

WITH_COVERAGE="false"
if [ "${1:-}" = "--coverage" ] || [ "${1:-}" = "-c" ]; then
    WITH_COVERAGE="true"
fi

if [ "$WITH_COVERAGE" = "true" ]; then
    echo "--- Testing APP (with coverage) ---"
    (cd "$ROOT_DIR/app" && pnpm run test:coverage)

    echo "--- Testing API (with coverage) ---"
    (
        cd "$ROOT_DIR/api"
        uv run python manage.py makemigrations --settings=School-Secretary.test_settings
        uv run coverage run manage.py test --settings=School-Secretary.test_settings
        uv run coverage report
    )
else
    echo "--- Testing APP ---"
    (cd "$ROOT_DIR/app" && pnpm run test)

    echo "--- Testing API ---"
    (
        cd "$ROOT_DIR/api"
        uv run python manage.py makemigrations --settings=School-Secretary.test_settings
        uv run python manage.py test --settings=School-Secretary.test_settings
    )
fi

echo "--- All tests finished successfully! ---"
