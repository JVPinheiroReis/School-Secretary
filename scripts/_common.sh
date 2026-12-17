#!/bin/bash

ROOT_DIR="$(dirname "$(dirname "$(realpath "${BASH_SOURCE[0]}")")")"

load_mise() {
    if command -v mise >/dev/null 2>&1; then
        eval "$(mise env -s bash)"
    fi
}

ensure_envs() {
    local force="${1:-false}"
    local created=0

    for dir in api app db; do
        local src="$ROOT_DIR/$dir/.env.example"
        local dst="$ROOT_DIR/$dir/.env"
        if [ "$force" = "true" ] || [ ! -f "$dst" ]; then
            cp "$src" "$dst"
            echo "  [env] Gerado $dir/.env"
            created=$((created + 1))
        fi
    done

    if [ "$created" -eq 0 ] && [ "$force" = "false" ]; then
        return 0
    fi
}

is_db_running() {
    local running
    running=$(cd "$ROOT_DIR" && docker compose ps --status running -q db 2>/dev/null || true)
    [ -n "$running" ]
}

ensure_db() {
    ensure_envs false
    if is_db_running; then
        echo "--- Banco de dados PostgreSQL já está rodando (pulando inicialização) ---"
        return 0
    fi

    echo "--- Iniciando banco de dados PostgreSQL ---"
    (cd "$ROOT_DIR" && docker compose up -d --wait)
    echo "--- Banco de dados pronto na porta ${PGPORT:-5432} ---"
}

ensure_api_deps() {
    if [ ! -d "$ROOT_DIR/api/.venv" ]; then
        echo "--- Sincronizando dependências do Backend (uv) ---"
        (cd "$ROOT_DIR/api" && uv sync --locked)
    fi
}

ensure_app_deps() {
    if [ ! -d "$ROOT_DIR/app/node_modules" ]; then
        echo "--- Instalando dependências do Frontend (npm) ---"
        (cd "$ROOT_DIR/app" && npm install)
    fi
}
