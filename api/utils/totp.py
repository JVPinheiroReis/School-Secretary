"""Pure-Python RFC 6238 TOTP (Time-based One-Time Password) utilities."""

import base64
import hashlib
import hmac
import secrets
import struct
import time
from urllib.parse import quote


def generate_totp_secret(num_bytes: int = 20) -> str:
    """Generate a random Base32-encoded secret without padding."""
    raw = secrets.token_bytes(num_bytes)
    return base64.b32encode(raw).decode("ascii").rstrip("=")


def _decode_secret(secret: str) -> bytes:
    cleaned = secret.strip().replace(" ", "").upper()
    padding = "=" * ((8 - len(cleaned) % 8) % 8)
    return base64.b32decode(cleaned + padding, casefold=True)


def get_totp_code(
    secret: str,
    for_time: float | None = None,
    interval: int = 30,
    digits: int = 6,
) -> str:
    """Compute a 6-digit RFC 6238 TOTP code for the given secret and timestamp."""
    timestamp = int(time.time() if for_time is None else for_time)
    counter = timestamp // interval
    key = _decode_secret(secret)
    msg = struct.pack(">Q", counter)
    digest = hmac.new(key, msg, hashlib.sha1).digest()
    offset = digest[-1] & 0x0F
    code_int = (
        ((digest[offset] & 0x7F) << 24)
        | ((digest[offset + 1] & 0xFF) << 16)
        | ((digest[offset + 2] & 0xFF) << 8)
        | (digest[offset + 3] & 0xFF)
    )
    return str(code_int % (10**digits)).zfill(digits)


def verify_totp_code(
    secret: str,
    code: str,
    window: int = 1,
    for_time: float | None = None,
    interval: int = 30,
    digits: int = 6,
) -> bool:
    """Verify a TOTP code with +/- window steps using constant-time comparison."""
    if not secret or not code:
        return False
    cleaned_code = "".join(ch for ch in str(code) if ch.isdigit())
    if len(cleaned_code) != digits:
        return False

    base_time = time.time() if for_time is None else for_time
    for step in range(-window, window + 1):
        expected = get_totp_code(
            secret,
            for_time=base_time + step * interval,
            interval=interval,
            digits=digits,
        )
        if hmac.compare_digest(expected, cleaned_code):
            return True
    return False


def build_otpauth_uri(
    secret: str,
    account_name: str,
    issuer: str = "School Secretary",
) -> str:
    """Build standard otpauth:// URI compatible with authenticator apps."""
    label = f"{quote(issuer)}:{quote(account_name)}"
    return f"otpauth://totp/{label}?secret={secret}&issuer={quote(issuer)}"
