#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

FORCE="false"
if [ "${1:-}" = "--force" ] || [ "${1:-}" = "-f" ]; then
    FORCE="true"
fi

echo "--- Generating .env files ---"
ensure_envs "$FORCE"
echo "Done. (Use '--force' to overwrite existing files.)"
