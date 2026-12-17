#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

cd "$ROOT_DIR"

echo "=== Setup do School Secretary ==="

if command -v mise >/dev/null 2>&1; then
    echo "--- Instalando runtimes via mise ---"
    mise install
fi

load_mise

echo "--- Verificando arquivos .env ---"
ensure_envs false

echo "--- Sincronizando dependências do Backend (uv) ---"
(cd "$ROOT_DIR/api" && uv sync --locked)

echo "--- Instalando dependências do Frontend (pnpm) ---"
(cd "$ROOT_DIR/app" && pnpm install --frozen-lockfile)

ensure_db

echo "--- Aplicando migrações do Django ---"
(cd "$ROOT_DIR/api" && uv run python manage.py makemigrations && uv run python manage.py migrate)
ensure_dev_root

echo ""
echo "Setup concluído! Execute './controller.sh start' para iniciar a aplicação."
