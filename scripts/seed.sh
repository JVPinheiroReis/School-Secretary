#!/bin/bash

set -e

SCRIPT_DIR="$(dirname "$(realpath "$0")")"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

load_mise
ensure_envs false
ensure_db
ensure_api_deps

echo "--- Aplicando migrações e populando banco local com dados escolares ---"
cd "$ROOT_DIR/api"
uv run python manage.py migrate
uv run python manage.py seed_dev_data "$@"

echo ""
echo "Contas de demonstração disponíveis (senha: dev123):"
echo "  Secretaria  : secretaria@colegioexemplo.edu.br"
echo "  Professor   : professor@colegioexemplo.edu.br"
echo "  Estudante   : aluno@colegioexemplo.edu.br"
echo "  Responsável : responsavel@colegioexemplo.edu.br"
echo "  Root        : root@colegioexemplo.edu.br (senha: root123)"
