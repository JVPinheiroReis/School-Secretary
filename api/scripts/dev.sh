#!/bin/sh
set -e

uv sync --locked
uv run python manage.py makemigrations
uv run python manage.py migrate
uv run python manage.py runserver 8000
