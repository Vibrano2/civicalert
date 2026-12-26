import base64
import hashlib
import hmac
import secrets
import struct
import time
from decimal import ROUND_HALF_UP, Decimal

from django.conf import settings
from django.utils import timezone


def sha256_hex(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def new_public_id() -> str:
    # Crypto-random, non-enumerable (audit H2): CA-2026-AB12CD34EF56
    return f"CA-{timezone.now().year}-{secrets.token_hex(6).upper()}"


def new_tracking_secret() -> str:
    return secrets.token_urlsafe(24)  # ~192 bits, shown to reporter once


def verify_tracking_secret(report, candidate) -> bool:
    if not candidate:
        return False
    return hmac.compare_digest(report.tracking_secret_hash, sha256_hex(str(candidate)))


def grid_snap(value) -> Decimal:
    """Snap a coordinate to a 0.01-degree grid (~1.1 km) for public pins."""
    return Decimal(str(value)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def new_auth_token():
    plain = secrets.token_urlsafe(32)
    return plain, sha256_hex(plain), plain[:8]


# --- TOTP (RFC 6238, stdlib only) -------------------------------------------

def new_totp_secret() -> str:
    return base64.b32encode(secrets.token_bytes(20)).decode().rstrip("=")


def _totp_at(secret_b32: str, counter: int) -> str:
    padded = secret_b32.upper() + "=" * (-len(secret_b32) % 8)
    key = base64.b32decode(padded)
    digest = hmac.new(key, struct.pack(">Q", counter), hashlib.sha1).digest()
    offset = digest[-1] & 0x0F
    code = (struct.unpack(">I", digest[offset:offset + 4])[0] & 0x7FFFFFFF) % 1_000_000
    return f"{code:06d}"


def verify_totp(secret_b32: str, code, window=1) -> bool:
    if not code or not str(code).isdigit():
        return False
    counter = int(time.time()) // 30
    return any(hmac.compare_digest(_totp_at(secret_b32, counter + d), str(code).zfill(6))
               for d in range(-window, window + 1))


def _fernet():
    from cryptography.fernet import Fernet

    key = base64.urlsafe_b64encode(hashlib.sha256(settings.SECRET_KEY.encode()).digest())
    return Fernet(key)


def encrypt_secret(plain: str) -> str:
    return _fernet().encrypt(plain.encode()).decode()


def decrypt_secret(cipher: str) -> str:
    return _fernet().decrypt(cipher.encode()).decode()


# --- Signed media download tokens -------------------------------------------

def sign_media_token(media_id, ttl_seconds=None) -> str:
    ttl = ttl_seconds if ttl_seconds is not None else settings.MEDIA_SIGNED_URL_TTL_SECONDS
    expiry = int(time.time()) + ttl
    payload = f"{media_id}:{expiry}"
    sig = hmac.new(settings.SECRET_KEY.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return f"{expiry}.{sig}"


def verify_media_token(media_id, token) -> bool:
    if not token or "." not in str(token):
        return False
    expiry_raw, _, sig = str(token).partition(".")
    if not expiry_raw.isdigit() or int(expiry_raw) < int(time.time()):
        return False
    expected = hmac.new(settings.SECRET_KEY.encode(),
                        f"{media_id}:{expiry_raw}".encode(), hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, sig)
