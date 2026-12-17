#!/bin/bash
set -e

if command -v mise >/dev/null 2>&1; then
    eval "$(mise env -s bash)"
fi

uv sync --locked
uv run python manage.py makemigrations
uv run python manage.py migrate
uv run python manage.py runserver 8000
