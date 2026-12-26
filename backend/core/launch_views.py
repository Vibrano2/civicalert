"""Launch-checklist endpoints: client-error intake and one-click
marketing unsubscribe. Both are deliberately small and fail closed."""
import json
import logging

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from .errors import error_response
from .launch import scrub_pii, verify_unsubscribe_token
from .models import EmailSuppression
from .services import audit

logger = logging.getLogger("core.client_errors")
User = get_user_model()

CLIENT_ERROR_MAX_BYTES = 8192


class ClientErrorThrottle(ScopedRateThrottle):
    scope = "client_error"


class UnsubscribeThrottle(ScopedRateThrottle):
    scope = "unsubscribe"


@api_view(["POST"])
@throttle_classes([ClientErrorThrottle])
def client_errors(request):
    """Accept a browser/mobile error report, scrub PII, log it, store
    nothing. Size-capped so this cannot be used as a log-flooding sink."""
    try:
        raw = json.dumps(request.data, default=str)
    except (TypeError, ValueError):
        return error_response(request, 400, "invalid_input", "Invalid error report.")
    if len(raw.encode("utf-8", "ignore")) > CLIENT_ERROR_MAX_BYTES:
        return error_response(request, 413, "payload_too_large",
                              "Error report is too large.")
    data = request.data if isinstance(request.data, dict) else {}
    entry = {
        "message": scrub_pii(str(data.get("message", ""))[:1000]),
        "stack": scrub_pii(str(data.get("stack", ""))[:4000]),
        "url": scrub_pii(str(data.get("url", ""))[:500]),
        "userAgent": scrub_pii(str(data.get("userAgent", ""))[:300]),
        "release": scrub_pii(str(data.get("release", ""))[:100]),
        "userId": request.user.id if getattr(request, "user", None) is not None else None,
        "requestId": getattr(request, "request_id", ""),
    }
    # Logs only (PII-scrubbed again by the logging filter as defence in
    # depth); no database row is created for client errors.
    logger.warning("client_error %s", json.dumps(entry))
    return Response({"message": "Received."}, status=202)


def _masked_email(email):
    local, _, domain = email.partition("@")
    return f"{local[:1]}***@{domain}" if domain else "***"


@api_view(["GET", "POST"])
@throttle_classes([UnsubscribeThrottle])
def unsubscribe(request, token):
    """GET returns a confirmation payload only (mail scanners prefetch
    links, so GET must never unsubscribe). POST is the RFC 8058 one-click
    action: suppress the address and clear marketing consent, idempotently."""
    payload = verify_unsubscribe_token(token)
    if payload is None:
        return error_response(request, 400, "invalid_token",
                              "This unsubscribe link is invalid.")
    email = str(payload["email"]).strip().lower()
    if request.method == "GET":
        already = EmailSuppression.objects.filter(email=email).exists()
        return Response({
            "email": _masked_email(email),
            "unsubscribed": already,
            "message": ("This address is already unsubscribed from CivicAlert "
                        "marketing email." if already else
                        "Confirm by POSTing to this URL to unsubscribe from "
                        "CivicAlert marketing email. Report notifications are "
                        "unaffected."),
        })
    user = None
    if payload.get("uid"):
        user = User.objects.filter(id=payload["uid"], email=email).first()
    if user is None:
        user = User.objects.filter(email=email).first()
    EmailSuppression.objects.get_or_create(
        email=email,
        defaults={"user": user, "reason": "one-click unsubscribe",
                  "source": "unsubscribe"})
    # Clear consent on every account with this address; consent_at is kept
    # as the historical record of when consent was originally given.
    User.objects.filter(email=email, marketing_email_consent=True).update(
        marketing_email_consent=False)
    audit(user, "marketing.unsubscribe", "user", user.id if user else "",
          {"suppressed": True, "at": timezone.now().isoformat()})
    return Response({"unsubscribed": True,
                     "message": "Unsubscribed from CivicAlert marketing email. "
                                "Report notifications are unaffected."})
