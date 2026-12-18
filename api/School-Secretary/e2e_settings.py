import os
from pathlib import Path

from .settings import *  # noqa: F401, F403

# File-backed SQLite so Django runserver handles multi-threaded requests
# without requiring Docker/PostgreSQL during Playwright E2E runs.
E2E_DB_PATH = os.environ.get("E2E_DB_PATH", str(BASE_DIR / "data" / "e2e.sqlite3"))
Path(E2E_DB_PATH).parent.mkdir(parents=True, exist_ok=True)

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": E2E_DB_PATH,
    }
}

DEBUG = True
ALLOWED_HOSTS = ["*"]
CORS_ALLOW_ALL_ORIGINS = True
EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"

PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.MD5PasswordHasher",
]
