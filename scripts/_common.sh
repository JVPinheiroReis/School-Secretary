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

DOCKER_CMD=()

resolve_docker() {
    if [ ${#DOCKER_CMD[@]} -gt 0 ]; then
        return 0
    fi

    if ! command -v docker >/dev/null 2>&1; then
        echo "Erro: Docker não está instalado ou não está no PATH." >&2
        exit 1
    fi

    local docker_err
    if docker_err=$(docker info 2>&1 >/dev/null); then
        DOCKER_CMD=(docker)
        return 0
    fi

    if echo "$docker_err" | grep -qi "permission denied" && [ "$(id -u)" -ne 0 ] && command -v sudo >/dev/null 2>&1; then
        echo "--- Permissão de administrador necessária para acessar o Docker ---"
        sudo -v
        DOCKER_CMD=(sudo docker)
        return 0
    fi

    DOCKER_CMD=(docker)
}

run_docker() {
    resolve_docker
    "${DOCKER_CMD[@]}" "$@"
}

get_db_port() {
    local port=""
    if [ -f "$ROOT_DIR/api/.env" ]; then
        port=$(grep -E '^DATABASE_PORT=' "$ROOT_DIR/api/.env" | tail -n 1 | cut -d '=' -f 2 | tr -d '"\r ')
    fi
    echo "${port:-5432}"
}

is_db_port_open() {
    local port
    port=$(get_db_port)
    (exec 3<>"/dev/tcp/127.0.0.1/$port") >/dev/null 2>&1
}

is_db_running() {
    resolve_docker
    local running
    running=$(cd "$ROOT_DIR" && run_docker compose ps --status running -q db 2>/dev/null || true)
    [ -n "$running" ]
}

ensure_db() {
    ensure_envs false
    local port
    port=$(get_db_port)

    if is_db_port_open; then
        echo "--- Banco de dados já está rodando em localhost:$port (pulando Docker) ---"
        return 0
    fi

    resolve_docker
    if is_db_running; then
        echo "--- Banco de dados PostgreSQL já está rodando (pulando inicialização) ---"
        return 0
    fi

    echo "--- Iniciando banco de dados PostgreSQL ---"
    (cd "$ROOT_DIR" && run_docker compose up -d --wait)
    echo "--- Banco de dados pronto na porta $port ---"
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
