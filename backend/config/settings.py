"""CivicAlert backend settings.

Fail-closed production: with DJANGO_DEBUG unset/0 the app refuses to boot
without DJANGO_SECRET_KEY and DJANGO_ALLOWED_HOSTS. Email OTP returns 503
until SMTP is configured. Private media lives outside the web root.
"""
import os
from pathlib import Path
from urllib.parse import unquote, urlparse

BASE_DIR = Path(__file__).resolve().parent.parent


def _load_dotenv():
    env_file = BASE_DIR / ".env"
    if not env_file.exists():
        return
    for line in env_file.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


_load_dotenv()


def env_bool(name, default=False):
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in ("1", "true", "yes", "on")


def env_int(name, default):
    raw = os.environ.get(name, "").strip()
    return int(raw) if raw else default


def env_float(name, default):
    raw = os.environ.get(name, "").strip()
    return float(raw) if raw else default


def env_list(name, default=""):
    return [v.strip() for v in os.environ.get(name, default).split(",") if v.strip()]


DEBUG = env_bool("DJANGO_DEBUG", False)
SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "")
ALLOWED_HOSTS = [h.strip() for h in os.environ.get("DJANGO_ALLOWED_HOSTS", "").split(",") if h.strip()]

if DEBUG:
    SECRET_KEY = SECRET_KEY or "dev-only-insecure-key-do-not-use-in-production"
    ALLOWED_HOSTS = ALLOWED_HOSTS or ["localhost", "127.0.0.1", "testserver"]
else:
    if not SECRET_KEY:
        raise RuntimeError("DJANGO_SECRET_KEY is required when DJANGO_DEBUG is off (fail-closed).")
    if not ALLOWED_HOSTS:
        raise RuntimeError("DJANGO_ALLOWED_HOSTS is required when DJANGO_DEBUG is off (fail-closed).")

INSTALLED_APPS = [
    "django.contrib.contenttypes",
    "django.contrib.auth",
    "rest_framework",
    "core",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "core.middleware.RequestIdAndCorsMiddleware",
    "django.middleware.common.CommonMiddleware",
    # Required for X_FRAME_OPTIONS to actually be sent.
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
AUTH_USER_MODEL = "core.User"

TEMPLATES = [{"BACKEND": "django.template.backends.django.DjangoTemplates", "DIRS": [], "APP_DIRS": True,
              "OPTIONS": {"context_processors": []}}]


def _database():
    url = os.environ.get("DATABASE_URL", "").strip()
    if not url:
        return {"ENGINE": "django.db.backends.sqlite3", "NAME": BASE_DIR / "db.sqlite3"}
    parsed = urlparse(url)
    if parsed.scheme in ("postgres", "postgresql"):
        return {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": parsed.path.lstrip("/"),
            "USER": unquote(parsed.username or ""),
            "PASSWORD": unquote(parsed.password or ""),
            "HOST": parsed.hostname or "",
            "PORT": str(parsed.port or 5432),
            "OPTIONS": {"sslmode": os.environ.get("DATABASE_SSLMODE", "prefer")},
        }
    if parsed.scheme == "sqlite":
        name = parsed.path.lstrip("/") or "db.sqlite3"
        return {"ENGINE": "django.db.backends.sqlite3", "NAME": BASE_DIR / name}
    raise RuntimeError(f"Unsupported DATABASE_URL scheme: {parsed.scheme}")


DATABASES = {"default": _database()}
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
USE_TZ = True
TIME_ZONE = "Africa/Lagos"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 10}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
]

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ["core.authentication.TokenAuthentication"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.AllowAny"],
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {"anon": "120/hour", "user": "600/hour", "auth": "20/hour",
                               "report_create": "30/hour", "track": "30/hour",
                               "follow_up": "10/hour", "flag": "10/hour",
                               "pilot_contact": "5/hour", "postcode": "30/hour",
                               "client_error": "60/hour",
                               "unsubscribe": "30/hour"},
    "EXCEPTION_HANDLER": "core.errors.exception_handler",
    "UNAUTHENTICATED_USER": None,
}

# Private evidence storage: never under a web-served directory.
PRIVATE_MEDIA_ROOT = Path(os.environ.get("PRIVATE_MEDIA_ROOT", BASE_DIR / "private_media"))
MAX_UPLOAD_BYTES = env_int("MAX_UPLOAD_BYTES", 5 * 1024 * 1024)
MAX_PHOTOS_PER_REPORT = env_int("MAX_PHOTOS_PER_REPORT", 5)
MEDIA_SIGNED_URL_TTL_SECONDS = env_int("MEDIA_SIGNED_URL_TTL_SECONDS", 3600)
# Request-size ceilings (defence in depth; per-photo cap is enforced again
# in core.media). Non-file body stays small; file count is capped.
DATA_UPLOAD_MAX_MEMORY_SIZE = env_int("DATA_UPLOAD_MAX_MEMORY_SIZE", 1024 * 1024)
DATA_UPLOAD_MAX_NUMBER_FIELDS = env_int("DATA_UPLOAD_MAX_NUMBER_FIELDS", 100)
DATA_UPLOAD_MAX_NUMBER_FILES = MAX_PHOTOS_PER_REPORT
FILE_UPLOAD_MAX_MEMORY_SIZE = MAX_UPLOAD_BYTES

# Strict CORS allowlist, env-driven, never wildcard. Localhost defaults
# apply in DEBUG only; production with no CORS_ALLOWED_ORIGINS allows no
# browser origin (fail-closed; native mobile is unaffected by CORS).
CORS_ALLOWED_ORIGINS = [
    o for o in env_list(
        "CORS_ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173" if DEBUG else "",
    ) if o != "*"
]
# Origins trusted for CSRF/Referer checks (scheme + host, comma-separated).
CSRF_TRUSTED_ORIGINS = env_list("CSRF_TRUSTED_ORIGINS")

REQUIRE_STAFF_2FA = env_bool("REQUIRE_STAFF_2FA", True)
AUTH_TOKEN_TTL_DAYS = env_int("AUTH_TOKEN_TTL_DAYS", 30)

# Email / OTP seam: fail-closed unless host + from address are configured.
EMAIL_HOST = os.environ.get("EMAIL_HOST", "")
EMAIL_PORT = env_int("EMAIL_PORT", 587)
EMAIL_HOST_USER = os.environ.get("EMAIL_HOST_USER", "")
EMAIL_HOST_PASSWORD = os.environ.get("EMAIL_HOST_PASSWORD", "")
EMAIL_USE_TLS = env_bool("EMAIL_USE_TLS", True)
DEFAULT_FROM_EMAIL = os.environ.get("DEFAULT_FROM_EMAIL", "")
EMAIL_BACKEND = os.environ.get("EMAIL_BACKEND", "django.core.mail.backends.smtp.EmailBackend")
EMAIL_CONFIGURED = bool(EMAIL_HOST and DEFAULT_FROM_EMAIL)
OTP_TTL_MINUTES = 10
OTP_MAX_ATTEMPTS = 5
OTP_COOLDOWN_SECONDS = 60

# Security headers / cookies. The API authenticates with bearer tokens
# (no session cookie), but session/CSRF cookies are still locked down in
# case Django admin or session auth is ever enabled.
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "same-origin"
X_FRAME_OPTIONS = "DENY"
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_HTTPONLY = True
CSRF_COOKIE_SAMESITE = "Lax"
# HSTS + HTTPS redirect are env-gated: enable only after HTTPS (incl. the
# proxy header below) is verified live, or browsers can be locked out.
# Start e.g. SECURE_HSTS_SECONDS=86400, then raise to 31536000.
SECURE_HSTS_SECONDS = env_int("SECURE_HSTS_SECONDS", 0)
SECURE_HSTS_INCLUDE_SUBDOMAINS = env_bool("SECURE_HSTS_INCLUDE_SUBDOMAINS", False)
SECURE_HSTS_PRELOAD = env_bool("SECURE_HSTS_PRELOAD", False)
SECURE_SSL_REDIRECT = env_bool("SECURE_SSL_REDIRECT", False)
if not DEBUG:
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    # cPanel/Passenger terminates TLS in front of Django.
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")


# Notification channels beyond email: fail-closed seams. No provider is
# configured by default, so WhatsApp/SMS notifications are recorded as
# skipped_unconfigured and never claimed as sent.
WHATSAPP_API_URL = os.environ.get("WHATSAPP_API_URL", "")
WHATSAPP_API_KEY = os.environ.get("WHATSAPP_API_KEY", "")
WHATSAPP_CONFIGURED = bool(WHATSAPP_API_URL and WHATSAPP_API_KEY)
SMS_API_URL = os.environ.get("SMS_API_URL", "")
SMS_API_KEY = os.environ.get("SMS_API_KEY", "")
SMS_CONFIGURED = bool(SMS_API_URL and SMS_API_KEY)

# NIPOST postcode adapter: gated on official access. Without credentials AND
# the owner-configured documented lookup URL, lookups return 503 unavailable
# and postcodes stay unverified (never fake "verified").
NIPOST_API_KEY = os.environ.get("NIPOST_API_KEY", "")
NIPOST_LOOKUP_URL = os.environ.get("NIPOST_LOOKUP_URL", "")
NIPOST_CONFIGURED = bool(NIPOST_API_KEY and NIPOST_LOOKUP_URL)

# --- Launch checklist seams ---------------------------------------------------

# Cache backs DRF throttling and the login lockout. LocMem is per-process
# (fine for the $0 cPanel pilot); use a shared backend (e.g. Redis) for a
# strict global lockout count across processes.
CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}

# Login lockout: failed password attempts per email+IP (core.launch).
LOGIN_LOCKOUT_MAX_ATTEMPTS = env_int("LOGIN_LOCKOUT_MAX_ATTEMPTS", 5)
LOGIN_LOCKOUT_WINDOW_SECONDS = env_int("LOGIN_LOCKOUT_WINDOW_SECONDS", 15 * 60)

# Cloudflare Turnstile: no-op until TURNSTILE_SECRET_KEY is set, then
# fail-closed on register/login/OTP-request/report-create/pilot/contact/
# flag. The matching site key belongs in the web/mobile client config.
TURNSTILE_SECRET_KEY = os.environ.get("TURNSTILE_SECRET_KEY", "")
TURNSTILE_VERIFY_URL = os.environ.get(
    "TURNSTILE_VERIFY_URL",
    "https://challenges.cloudflare.com/turnstile/v0/siteverify")

# Absolute base for signed unsubscribe links in marketing email, e.g.
# https://api.civicalert.site (no trailing slash needed). Marketing mail
# refuses to send while this is unset (no compliant unsubscribe URL).
PUBLIC_API_BASE_URL = os.environ.get("PUBLIC_API_BASE_URL", "").rstrip("/")

# Encrypted backups (manage.py backup_data / restore_data). The passphrase
# is read from the BACKUP_PASSPHRASE environment variable by the commands
# only and is never stored in settings or printed.
BACKUP_DIR = Path(os.environ.get("BACKUP_DIR", BASE_DIR / "backups"))
BACKUP_RETENTION_DAYS = env_int("BACKUP_RETENTION_DAYS", 30)

# PII-scrubbed logging: every record passes core.launch.PIIScrubbingFilter
# (emails/phones/tokens/secrets/precise coordinates) before formatting.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "filters": {
        "pii_scrub": {"()": "core.launch.PIIScrubbingFilter"},
    },
    "formatters": {
        "simple": {"format": "%(asctime)s %(levelname)s %(name)s %(message)s"},
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "simple",
            "filters": ["pii_scrub"],
        },
    },
    "root": {"handlers": ["console"], "level": os.environ.get("DJANGO_LOG_LEVEL", "INFO")},
    "loggers": {
        "django": {"handlers": ["console"], "level": "INFO", "propagate": False},
        "core": {"handlers": ["console"], "level": "INFO", "propagate": False},
    },
}

# Sentry seam (optional dependency, deliberately NOT in requirements.txt):
# set SENTRY_DSN and `pip install sentry-sdk` in the app virtualenv to
# enable. Without the package or the DSN this is a silent no-op.
# send_default_pii=False always; tracing defaults to 0 (errors only).
SENTRY_DSN = os.environ.get("SENTRY_DSN", "")
SENTRY_TRACES_SAMPLE_RATE = env_float("SENTRY_TRACES_SAMPLE_RATE", 0.0)
SENTRY_ENVIRONMENT = os.environ.get("SENTRY_ENVIRONMENT", "")
if SENTRY_DSN:
    try:
        import sentry_sdk
    except ImportError:
        sentry_sdk = None
    if sentry_sdk is not None:
        sentry_sdk.init(
            dsn=SENTRY_DSN,
            send_default_pii=False,
            traces_sample_rate=SENTRY_TRACES_SAMPLE_RATE,
            environment=SENTRY_ENVIRONMENT or None,
        )
