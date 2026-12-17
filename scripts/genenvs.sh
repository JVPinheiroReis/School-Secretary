#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

FORCE="false"
if [ "${1:-}" = "--force" ] || [ "${1:-}" = "-f" ]; then
    FORCE="true"
fi

echo "--- Gerando arquivos .env ---"
ensure_envs "$FORCE"
echo "Concluído. (Use '--force' para sobrescrever arquivos existentes.)"
