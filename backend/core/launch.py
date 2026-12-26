"""Launch-checklist seams: Turnstile, login lockout, PII-scrubbed logging,
marketing-consent helpers and signed unsubscribe tokens.

Import discipline: this module is referenced from settings.LOGGING, which
Django configures before the app registry is populated. It must therefore
only import the standard library at module level (no models, no DRF).
Settings and cache are imported lazily inside functions.
"""
import base64
import hashlib
import hmac
import json
import logging
import re
import traceback
import urllib.parse
import urllib.request

# --- PII scrubbing -----------------------------------------------------------

_EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
_BEARER_RE = re.compile(r"(?i)\bBearer\s+[A-Za-z0-9._\-+/=]+")
# key=value / key: value for secret-shaped keys (value may be quoted).
_SECRET_KV_RE = re.compile(
    r"(?i)\b(password|passwd|pwd|token|secret|api[_-]?key|otp|code|"
    r"tracking[_-]?secret|authorization|cookie|session)\b(\s*[:=]\s*)"
    r"(\"[^\"]*\"|'[^']*'|[^\s,;}\]]+)"
)
# Precise coordinates: 4+ decimal places (~11 m or better). Public grid pins
# are 2 dp and survive; precise_lat/lng are 7 dp and are scrubbed.
_COORD_RE = re.compile(r"-?\d{1,3}\.\d{4,}\b")
# Nigerian mobile (+234 / 0 prefix) and generic international numbers.
_PHONE_RE = re.compile(
    r"(?:\+234[\s\-]?|(?<!\d)0)[789][01]\d{8}\b"
    r"|\+\d{1,3}[\s\-]\(?\d{2,4}\)?(?:[\s\-]\d{3,4}){2,3}\b"
)
# Long opaque tokens (auth/tracking secrets, hashes, signed payloads).
_LONG_TOKEN_RE = re.compile(r"\b[A-Za-z0-9_\-]{32,}\b")


def scrub_pii(value):
    """Return `value` as text with emails, phones, tokens/secrets and
    precise coordinates replaced by placeholders. Safe on any object."""
    text = value if isinstance(value, str) else str(value)
    text = _BEARER_RE.sub("Bearer [redacted]", text)
    text = _SECRET_KV_RE.sub(r"\1\2[redacted]", text)
    text = _EMAIL_RE.sub("[email]", text)
    text = _COORD_RE.sub("[coord]", text)
    text = _PHONE_RE.sub("[phone]", text)
    text = _LONG_TOKEN_RE.sub("[token]", text)
    return text


class PIIScrubbingFilter(logging.Filter):
    """Logging filter: scrubs the rendered message (and any traceback)
    before a handler formats it, so PII never reaches log files/Sentry."""

    def filter(self, record):
        try:
            record.msg = scrub_pii(record.getMessage())
            record.args = ()
        except Exception:
            record.msg = "[unformattable log record scrubbed]"
            record.args = ()
        if record.exc_info and record.exc_info[0] is not None:
            try:
                record.exc_text = scrub_pii(
                    "".join(traceback.format_exception(*record.exc_info)))
            except Exception:
                record.exc_text = "[traceback scrubbed]"
        return True


# --- Request helpers ---------------------------------------------------------

def client_ip(request):
    """Best-effort client IP. Behind cPanel/Passenger the first
    X-Forwarded-For hop is the client (same convention as the existing
    identity hash in workflow_views); REMOTE_ADDR is the fallback."""
    forwarded = ""
    headers = getattr(request, "headers", None)
    if headers is not None:
        forwarded = headers.get("X-Forwarded-For", "") or ""
    if forwarded:
        return forwarded.split(",")[0].strip()
    meta = getattr(request, "META", {}) or {}
    return meta.get("REMOTE_ADDR", "") or ""


def _request_data(request):
    data = getattr(request, "data", None)
    if data is None:
        data = getattr(request, "POST", None) or {}
    return data


# --- Turnstile (Cloudflare) seam ---------------------------------------------
# No-op when TURNSTILE_SECRET_KEY is unconfigured (local/demo keep working).
# Fail-closed when configured: missing token, a negative siteverify verdict,
# a malformed reply or any network error all reject the submission.

def _post_siteverify(secret, token, remote_ip):
    """POST to Cloudflare siteverify; returns the decoded JSON dict.
    Split out so tests can mock the network boundary."""
    from django.conf import settings

    url = getattr(settings, "TURNSTILE_VERIFY_URL",
                  "https://challenges.cloudflare.com/turnstile/v0/siteverify")
    body = urllib.parse.urlencode(
        {"secret": secret, "response": token, "remoteip": remote_ip}).encode()
    req = urllib.request.Request(
        url, data=body,
        headers={"Content-Type": "application/x-www-form-urlencoded"})
    with urllib.request.urlopen(req, timeout=5) as response:
        return json.loads(response.read().decode("utf-8", "replace"))


def verify_turnstile(request):
    """True if the request may proceed. See module note: unconfigured
    secret = no-op True; configured = fail-closed."""
    from django.conf import settings

    secret = (getattr(settings, "TURNSTILE_SECRET_KEY", "") or "").strip()
    if not secret:
        return True
    data = _request_data(request)
    token = ""
    try:
        token = str(data.get("turnstileToken") or data.get("cf-turnstile-response") or "")
    except AttributeError:
        token = ""
    if not token.strip():
        return False
    try:
        result = _post_siteverify(secret, token.strip(), client_ip(request))
    except Exception:
        return False
    return isinstance(result, dict) and result.get("success") is True


def turnstile_gate(request):
    """None if the request may proceed, else a 400 error Response."""
    if verify_turnstile(request):
        return None
    from .errors import error_response

    return error_response(request, 400, "turnstile_failed",
                          "Verification failed. Please try again.")


# --- Login lockout -----------------------------------------------------------
# Failed password attempts are counted per email+IP in the Django cache.
# Defaults: 5 failures inside a 15-minute window lock further attempts
# (even with the correct password) until the window expires. The response
# stays the generic invalid-credentials error either way, so lockout state
# is not an account-enumeration oracle. NOTE: the default LocMem cache is
# per-process; on multi-process hosting point CACHES at a shared backend
# (e.g. Redis) for a strict global count. Per-process counting still slows
# credential stuffing on the $0 cPanel path.

def _lockout_key(email, ip):
    digest = hashlib.sha256(f"{(email or '').strip().lower()}|{ip or ''}".encode()).hexdigest()
    return f"login-lockout:{digest}"


def login_lockout_max_attempts():
    from django.conf import settings

    return max(1, int(getattr(settings, "LOGIN_LOCKOUT_MAX_ATTEMPTS", 5)))


def login_lockout_window_seconds():
    from django.conf import settings

    return max(60, int(getattr(settings, "LOGIN_LOCKOUT_WINDOW_SECONDS", 15 * 60)))


def is_login_locked(email, ip):
    from django.core.cache import cache

    count = cache.get(_lockout_key(email, ip), 0) or 0
    return count >= login_lockout_max_attempts()


def record_login_failure(email, ip):
    """Increment the failure count; returns (count, locked). The window
    starts at the first failure and is not extended by later failures."""
    from django.core.cache import cache

    key = _lockout_key(email, ip)
    try:
        count = cache.incr(key)
    except ValueError:
        # Key absent (or expired): start a fresh window. add() guards the
        # race where two first-failures land together.
        if cache.add(key, 1, timeout=login_lockout_window_seconds()):
            count = 1
        else:
            try:
                count = cache.incr(key)
            except ValueError:
                cache.set(key, 1, timeout=login_lockout_window_seconds())
                count = 1
    return count, count >= login_lockout_max_attempts()


def clear_login_failures(email, ip):
    from django.core.cache import cache

    cache.delete(_lockout_key(email, ip))


# --- Marketing consent / attribution -----------------------------------------

_ATTRIBUTION_KEYS = {
    "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
    "landing", "landingPage", "referrer",
}


def sanitize_attribution(raw, top_level=None):
    """Keep only utm_*/landing/referrer attribution, as capped strings.
    Anything else (emails, click ids, arbitrary keys) is dropped."""
    cleaned = {}
    sources = []
    if isinstance(raw, dict):
        sources.append(raw)
    if isinstance(top_level, dict):
        sources.append(top_level)
    for source in sources:
        for key, value in source.items():
            if key not in _ATTRIBUTION_KEYS:
                continue
            if isinstance(value, (dict, list)):
                continue
            text = str(value).strip()[:200]
            if text:
                cleaned[key] = text
    return cleaned


def parse_consent(value):
    """Consent is opt-in only: anything but an explicit true is False.
    Checkboxes are unchecked by default on the client; a missing field
    therefore means no consent."""
    if value is True:
        return True
    if isinstance(value, str):
        return value.strip().lower() in ("true", "1", "yes", "on")
    return value == 1 and not isinstance(value, bool)


# --- Signed unsubscribe tokens ------------------------------------------------
# HMAC-signed, non-expiring (unsubscribe links must keep working), carrying
# only the email + user id. Verification is constant-time.

def _unsubscribe_signature(payload_b64):
    from django.conf import settings

    return hmac.new(settings.SECRET_KEY.encode(),
                    f"unsubscribe:{payload_b64}".encode(),
                    hashlib.sha256).hexdigest()


def make_unsubscribe_token(email, user_id=None):
    payload = json.dumps({"email": (email or "").strip().lower(), "uid": user_id},
                         separators=(",", ":"), sort_keys=True).encode()
    payload_b64 = base64.urlsafe_b64encode(payload).decode().rstrip("=")
    return f"{payload_b64}.{_unsubscribe_signature(payload_b64)}"


def verify_unsubscribe_token(token):
    """Returns {"email":..., "uid":...} or None for any invalid token."""
    if not token or "." not in str(token):
        return None
    payload_b64, _, signature = str(token).partition(".")
    if not payload_b64 or not hmac.compare_digest(
            _unsubscribe_signature(payload_b64), signature):
        return None
    try:
        padded = payload_b64 + "=" * (-len(payload_b64) % 4)
        payload = json.loads(base64.urlsafe_b64decode(padded.encode()).decode())
    except Exception:
        return None
    if not isinstance(payload, dict) or "@" not in str(payload.get("email", "")):
        return None
    return payload


def unsubscribe_url(email, user_id=None):
    """Absolute one-click unsubscribe URL, or "" when PUBLIC_API_BASE_URL
    is unconfigured (marketing mail must not be sent without one)."""
    from django.conf import settings

    base = (getattr(settings, "PUBLIC_API_BASE_URL", "") or "").strip().rstrip("/")
    if not base:
        return ""
    return f"{base}/api/v1/unsubscribe/{make_unsubscribe_token(email, user_id)}/"
