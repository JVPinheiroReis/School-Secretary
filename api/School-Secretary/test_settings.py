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

# Silence expected 4xx/middleware/signal/PDF logs so test output stays clean.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {
        "null": {
            "class": "logging.NullHandler",
        },
    },
    "root": {
        "handlers": ["null"],
        "level": "CRITICAL",
    },
    "loggers": {
        "django.request": {
            "handlers": ["null"],
            "level": "CRITICAL",
            "propagate": False,
        },
        "xhtml2pdf": {
            "handlers": ["null"],
            "level": "CRITICAL",
            "propagate": False,
        },
        "school": {
            "handlers": ["null"],
            "level": "CRITICAL",
            "propagate": False,
        },
        "users": {
            "handlers": ["null"],
            "level": "CRITICAL",
            "propagate": False,
        },
    },
}
