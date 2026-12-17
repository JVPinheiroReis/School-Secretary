#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"

cd "$SCRIPT_DIR/.."

echo "--- Starting Database Container ---"
docker compose up -d --build --wait

echo "--- Database is up and healthy ---"
