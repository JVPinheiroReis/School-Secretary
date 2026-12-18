#!/bin/bash

set -e

ROOT_DIR="$(dirname "$(realpath "$0")")"
SCRIPT_DIR="$ROOT_DIR/scripts"

print_help() {
    cat << 'EOF'
School Secretary CLI (./controller.sh)

Usage: ./controller.sh <command> [options]

Main commands:
  setup                      Initial full setup (mise, .env, deps, database, and migrations)
  start | dev                Ensure database is up, apply migrations, and start API (:8000) + App (:3000)
  stop [--all]               Stop API and App (use '--all' to also stop PostgreSQL)
  restart                    Restart API and App (keeping PostgreSQL running)
  api                        Ensure database is up and start only the Backend (:8000)
  app                        Start only the Frontend (:3000)
  test [--coverage] [--e2e]  Run frontend and backend tests (in-memory SQLite, no Docker)
  e2e [args...]              Run Playwright E2E suite starting API and App on temporary SQLite

Database (PostgreSQL via Docker):
  db start                   Start PostgreSQL (skip if already running)
  db stop                    Stop the PostgreSQL container
  db restart                 Restart the PostgreSQL container
  db status                  Show current container status
  db logs                    Follow PostgreSQL logs in real time
  db reset                   Recreate database from scratch (removes data volume)

Utilities:
  seed                       Seed local database with classes, lessons, events, and demo accounts (idempotent)
  createsuperuser            Create a Django superuser (ensures database is up first)
  genenvs [--force]          Generate .env files from .env.example templates
  help                       Show this help message
EOF
}

if [ $# -eq 0 ]; then
    print_help
    exit 0
fi

# Filter legacy --no-confirm flag for compatibility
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
    echo "Unknown command: '$COMMAND'"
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
