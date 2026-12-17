from .settings import *  # noqa: F401, F403

# Use a fast password hasher in tests to keep the suite snappy.
PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.MD5PasswordHasher",
]
