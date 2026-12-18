#!/bin/bash

set -e

ROOT_DIR="$(dirname "$(realpath "$0")")"
SCRIPT_DIR="$ROOT_DIR/scripts"

print_help() {
    cat << 'EOF'
School Secretary CLI (./controller.sh)

Uso: ./controller.sh <comando> [opções]

Comandos principais:
  setup                Configuração inicial completa (mise, .env, deps, banco e migrações)
  start | dev          Garante o banco de pé, aplica migrações e inicia API (:8000) + App (:3000)
  stop [--all]         Encerra API e App (use '--all' para parar também o PostgreSQL)
  restart              Reinicia API e App (mantendo o PostgreSQL ligado)
  api                  Garante o banco de pé e inicia apenas o Backend (:8000)
  app                  Inicia apenas o Frontend (:3000)
  test [--coverage] [--e2e]  Executa testes de frontend e backend (SQLite em memória, sem Docker)
  e2e [args...]        Executa a suíte E2E Playwright subindo API e App em SQLite temporário

Banco de dados (PostgreSQL via Docker):
  db start             Inicia o PostgreSQL (ignora se já estiver rodando)
  db stop              Para o container do PostgreSQL
  db restart           Reinicia o container do PostgreSQL
  db status            Mostra o estado atual do container
  db logs              Acompanha os logs do PostgreSQL em tempo real
  db reset             Recria o banco do zero (remove o volume de dados)

Utilitários:
  seed                 Popula o banco local com turmas, aulas, eventos e contas demo (idempotente)
  createsuperuser      Cria um superusuário Django (garante o banco de pé antes)
  genenvs [--force]    Gera arquivos .env a partir dos .env.example
  help                 Exibe esta ajuda
EOF
}

if [ $# -eq 0 ]; then
    print_help
    exit 0
fi

# Filtra flag legada --no-confirm para compatibilidade
ARGS=()
for arg in "$@"; do
    if [ "$arg" != "--no-confirm" ]; then
        ARGS+=("$arg")
    fi
done

if [ ${#ARGS[@]} -eq 0 ]; then
    print_help
    exit 0
fi

COMMAND="${ARGS[0]}"
REST_ARGS=("${ARGS[@]:1}")

case "$COMMAND" in
    help|-h|--help)
        print_help
        exit 0
        ;;
    dev)
        COMMAND="start"
        ;;
esac

SCRIPT_PATH="$SCRIPT_DIR/$COMMAND.sh"

if [ ! -f "$SCRIPT_PATH" ]; then
    echo "Comando desconhecido: '$COMMAND'"
    echo ""
    print_help
    exit 1
fi

chmod +x "$SCRIPT_PATH"

OS=$(uname -s)
if [[ "$OS" == "MINGW"* || "$OS" == "CYGWIN"* || "$OS" == "MSYS"* ]]; then
    winpty bash "$SCRIPT_PATH" "${REST_ARGS[@]}"
else
    bash "$SCRIPT_PATH" "${REST_ARGS[@]}"
fi
