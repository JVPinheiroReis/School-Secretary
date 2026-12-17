#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"

cd "$SCRIPT_DIR/.."

if command -v mise >/dev/null 2>&1; then
    eval "$(mise env -s bash)"
fi

cleanup() {
    echo "--- Stopping and Removing Test Database Container ---"
    docker compose -f compose.test.yaml down -v
}

on_failure() {
    echo "--- Showing Test Database Logs (Failure) ---"
    docker compose -f compose.test.yaml logs
    echo "--- Something Went Wrong ---"
}

trap cleanup EXIT
trap on_failure ERR

echo "--- Cleaning Test Database Container ---"
docker compose -f compose.test.yaml down -v || true

echo "--- Starting Test Database Container ---"
docker compose -f compose.test.yaml up -d --build --wait

echo "--- Testing APP ---"
(cd app && npm run test)

echo "--- Testing API ---"
(cd api && uv sync --locked && DATABASE_HOST=localhost DATABASE_PORT="${TEST_PGPORT:-5433}" uv run python manage.py makemigrations && DATABASE_HOST=localhost DATABASE_PORT="${TEST_PGPORT:-5433}" uv run python manage.py test --settings=School-Secretary.test_settings)

echo "--- All tests finished successfully! ---"
