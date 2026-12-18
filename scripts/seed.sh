#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

load_mise
ensure_envs false
ensure_db
ensure_api_deps

echo "--- Applying migrations and seeding local database with school data ---"
cd "$ROOT_DIR/api"
uv run python manage.py migrate
uv run python manage.py seed_dev_data "$@"

echo ""
echo "Available demo accounts (password: dev123):"
echo "  Staff    : secretaria@colegioexemplo.edu.br"
echo "  Professor: professor@colegioexemplo.edu.br"
echo "  Student  : aluno@colegioexemplo.edu.br"
echo "  Guardian : responsavel@colegioexemplo.edu.br"
echo "  Root     : root@colegioexemplo.edu.br (password: root123)"
