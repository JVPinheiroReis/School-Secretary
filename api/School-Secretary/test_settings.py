from .settings import *  # noqa: F401, F403

# Use in-memory SQLite so tests run fast without requiring Docker/PostgreSQL.
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": ":memory:",
    }
}

# Use a fast password hasher in tests to keep the suite snappy.
PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.MD5PasswordHasher",
]
