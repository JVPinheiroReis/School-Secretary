#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

load_mise
ensure_api_deps
ensure_app_deps

WITH_COVERAGE="false"
WITH_E2E="false"
E2E_ONLY="false"

for arg in "$@"; do
    case "$arg" in
        --coverage|-c)
            WITH_COVERAGE="true"
            ;;
        --e2e)
            WITH_E2E="true"
            ;;
        --e2e-only)
            E2E_ONLY="true"
            WITH_E2E="true"
            ;;
    esac
done

if [ "$E2E_ONLY" != "true" ]; then
    if [ "$WITH_COVERAGE" = "true" ]; then
        echo "--- Testing APP (with coverage) ---"
        (cd "$ROOT_DIR/app" && pnpm run test:coverage)

        echo "--- Testing API (with coverage) ---"
        (
            cd "$ROOT_DIR/api"
            uv run python manage.py makemigrations --check --dry-run --settings=School-Secretary.test_settings
            uv run coverage run manage.py test --settings=School-Secretary.test_settings
            uv run coverage report
        )
    else
        echo "--- Testing APP ---"
        (cd "$ROOT_DIR/app" && pnpm run test)

        echo "--- Testing API ---"
        (
            cd "$ROOT_DIR/api"
            uv run python manage.py makemigrations --check --dry-run --settings=School-Secretary.test_settings
            uv run python manage.py test --settings=School-Secretary.test_settings
        )
    fi
fi

if [ "$WITH_E2E" = "true" ]; then
    echo "--- Testing E2E (Playwright) ---"
    bash "$SCRIPT_DIR/e2e.sh"
fi

echo "--- All tests finished successfully! ---"
