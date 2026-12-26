"""Auth: email/password, email OTP (SMTP seam, fail-closed), TOTP 2FA for
staff, opaque revocable bearer tokens (web + mobile)."""
import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from .errors import error_response
from .launch import (clear_login_failures, client_ip, is_login_locked,
                     parse_consent, record_login_failure,
                     sanitize_attribution, turnstile_gate)
from .models import AuthToken, EmailOTP, Role, RoleAssignment, TOTPDevice
from .scope import active_assignments, is_staff
from .security import (decrypt_secret, encrypt_secret, new_auth_token,
                       new_totp_secret, sha256_hex, verify_totp)
from .services import audit

User = get_user_model()


class AuthThrottle(ScopedRateThrottle):
    scope = "auth"


def issue_token(user, device_label="", totp_verified=False):
    plain, key_hash, prefix = new_auth_token()
    AuthToken.objects.create(
        user=user, key_hash=key_hash, prefix=prefix, device_label=device_label,
        totp_verified=totp_verified,
        expires_at=timezone.now() + timedelta(days=settings.AUTH_TOKEN_TTL_DAYS),
    )
    return plain


def user_payload(user):
    return {
        "id": user.id, "email": user.email, "displayName": user.display_name,
        "emailVerified": user.email_verified_at is not None,
        "roles": [{"role": a.role, "scopeState": a.scope_state, "scopeLga": a.scope_lga,
                   "categories": list(a.categories.values_list("slug", flat=True))}
                  for a in active_assignments(user)],
        "totpEnrolled": hasattr(user, "totp_device") and user.totp_device.confirmed_at is not None,
        "marketingEmailConsent": bool(getattr(user, "marketing_email_consent", False)),
        "phoneConsent": bool(getattr(user, "phone_consent", False)),
    }


def _totp_ok(user, code):
    device = getattr(user, "totp_device", None)
    if device is None or device.confirmed_at is None:
        return False
    return verify_totp(decrypt_secret(device.secret_encrypted), code)


@api_view(["POST"])
@throttle_classes([AuthThrottle])
def register(request):
    gate = turnstile_gate(request)
    if gate:
        return gate
    email = str(request.data.get("email", "")).strip().lower()
    password = str(request.data.get("password", ""))
    if "@" not in email or not password:
        return error_response(request, 400, "invalid_input", "Email and password are required.")
    if User.objects.filter(email=email).exists():
        # Enumeration-safe: same response shape as success, no account created.
        return Response({"message": "If this email can be registered, your account is ready to sign in."}, status=201)
    try:
        validate_password(password)
    except DjangoValidationError as exc:
        return error_response(request, 400, "weak_password", " ".join(exc.messages))
    # Marketing/phone consent is opt-in only: unchecked/absent = no consent.
    # Attribution is sanitized to utm_*/landing/referrer before storage.
    marketing_consent = parse_consent(
        request.data.get("marketingEmailConsent",
                         request.data.get("marketing_email_consent")))
    phone_consent = parse_consent(
        request.data.get("phoneConsent", request.data.get("phone_consent")))
    now = timezone.now()
    user = User.objects.create_user(
        username=email, email=email, password=password,
        display_name=str(request.data.get("displayName", ""))[:120],
        marketing_email_consent=marketing_consent,
        marketing_consent_at=now if marketing_consent else None,
        phone_consent=phone_consent,
        phone_consent_at=now if phone_consent else None,
        attribution=sanitize_attribution(request.data.get("attribution"),
                                         request.data))
    RoleAssignment.objects.create(user=user, role=Role.REPORTER)
    audit(user, "auth.register", "user", user.id,
          {"marketingConsent": marketing_consent, "phoneConsent": phone_consent})
    # Identical response whether or not the email already existed
    # (enumeration-safe); the client signs in next to obtain a token.
    return Response({"message": "If this email can be registered, your account is ready to sign in."},
                    status=201)


@api_view(["POST"])
@throttle_classes([AuthThrottle])
def login(request):
    gate = turnstile_gate(request)
    if gate:
        return gate
    email = str(request.data.get("email", "")).strip().lower()
    ip = client_ip(request)
    # Generic error for every failure mode (unknown email, wrong password,
    # locked out) so responses never enumerate accounts or lockout state.
    invalid = error_response(request, 401, "invalid_credentials",
                             "Email or password is incorrect.")
    if is_login_locked(email, ip):
        audit(None, "auth.login_locked", "user", sha256_hex(email),
              {"emailHash": sha256_hex(email), "ipHash": sha256_hex(ip)})
        return invalid
    user = authenticate(request, username=email, password=str(request.data.get("password", "")))
    if user is None:
        count, locked = record_login_failure(email, ip)
        # Audit the failure without the password (or raw email/IP).
        audit(None, "auth.login_failed", "user", sha256_hex(email),
              {"emailHash": sha256_hex(email), "ipHash": sha256_hex(ip),
               "attempts": count, "locked": locked})
        return invalid
    totp_verified = False
    if is_staff(user):
        device = getattr(user, "totp_device", None)
        enrolled = device is not None and device.confirmed_at is not None
        if enrolled:
            if not _totp_ok(user, request.data.get("totpCode")):
                return error_response(request, 401, "totp_required",
                                      "A valid authenticator code is required for staff sign-in.")
            totp_verified = True
        elif settings.REQUIRE_STAFF_2FA:
            # Token is issued but staff endpoints stay blocked until TOTP
            # enrollment is confirmed (see staff gate in core.views).
            totp_verified = False
    clear_login_failures(email, ip)  # success resets the lockout counter
    audit(user, "auth.login", "user", user.id)
    return Response({"token": issue_token(user, request.data.get("deviceLabel", ""), totp_verified),
                     "user": user_payload(user),
                     "totpEnrollmentRequired": bool(
                         is_staff(user) and settings.REQUIRE_STAFF_2FA and not totp_verified)})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout(request):
    token = getattr(request, "auth_token", None)
    if token is not None:
        token.revoked_at = timezone.now()
        token.save(update_fields=["revoked_at"])
    audit(request.user, "auth.logout", "user", request.user.id)
    return Response({"message": "Signed out. This token is revoked."})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout_all(request):
    request.user.auth_tokens.filter(revoked_at__isnull=True).update(revoked_at=timezone.now())
    audit(request.user, "auth.logout_all", "user", request.user.id)
    return Response({"message": "All tokens revoked."})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    return Response(user_payload(request.user))


# --- Email OTP ---------------------------------------------------------------

@api_view(["POST"])
@throttle_classes([AuthThrottle])
def otp_request(request):
    """Enumeration-safe. Fail-closed 503 before any account lookup when SMTP
    is unconfigured, so the response reveals nothing about the email."""
    gate = turnstile_gate(request)
    if gate:
        return gate
    if not settings.EMAIL_CONFIGURED:
        return error_response(request, 503, "email_unconfigured",
                              "Email verification is not configured yet. Please try again later.")
    email = str(request.data.get("email", "")).strip().lower()
    purpose = request.data.get("purpose", "verify")
    if purpose not in ("verify", "login"):
        purpose = "verify"
    generic = Response({"message": "If an account exists for this email, a code has been sent."})
    user = User.objects.filter(email=email, is_active=True).first()
    if user is None:
        return generic
    recent = EmailOTP.objects.filter(email=email, purpose=purpose).order_by("-created_at").first()
    if recent and (timezone.now() - recent.created_at).total_seconds() < settings.OTP_COOLDOWN_SECONDS:
        return generic  # cooldown, silently
    code = f"{secrets.randbelow(1_000_000):06d}"
    EmailOTP.objects.create(
        email=email, purpose=purpose,
        code_hash=sha256_hex(f"{settings.SECRET_KEY}:{email}:{purpose}:{code}"),
        expires_at=timezone.now() + timedelta(minutes=settings.OTP_TTL_MINUTES))
    try:
        send_mail("Your CivicAlert verification code",
                  f"Your CivicAlert code is {code}. It expires in {settings.OTP_TTL_MINUTES} minutes.",
                  settings.DEFAULT_FROM_EMAIL, [email], fail_silently=False)
    except Exception:
        return error_response(request, 503, "email_unavailable",
                              "Email could not be sent right now. Please try again later.")
    return generic


@api_view(["POST"])
@throttle_classes([AuthThrottle])
def otp_verify(request):
    email = str(request.data.get("email", "")).strip().lower()
    code = str(request.data.get("code", "")).strip()
    purpose = request.data.get("purpose", "verify")
    if purpose not in ("verify", "login"):
        purpose = "verify"
    otp = (EmailOTP.objects.filter(email=email, purpose=purpose, consumed_at__isnull=True)
           .order_by("-created_at").first())
    invalid = error_response(request, 401, "invalid_code", "Code is invalid or expired.")
    if otp is None or otp.expires_at <= timezone.now() or otp.attempts >= settings.OTP_MAX_ATTEMPTS:
        return invalid
    expected = sha256_hex(f"{settings.SECRET_KEY}:{email}:{purpose}:{code}")
    import hmac as _hmac
    if not _hmac.compare_digest(otp.code_hash, expected):
        otp.attempts += 1
        otp.save(update_fields=["attempts"])
        return invalid
    otp.consumed_at = timezone.now()
    otp.save(update_fields=["consumed_at"])
    user = User.objects.filter(email=email, is_active=True).first()
    if user is None:
        return invalid
    if user.email_verified_at is None:
        user.email_verified_at = timezone.now()
        user.save(update_fields=["email_verified_at"])
    audit(user, "auth.otp_verified", "user", user.id, {"purpose": purpose})
    # Staff still need TOTP at password login; an OTP token alone does not
    # unlock staff endpoints when REQUIRE_STAFF_2FA is on (totp_verified=False).
    return Response({"token": issue_token(user, request.data.get("deviceLabel", "")),
                     "user": user_payload(user)})


# --- TOTP 2FA ----------------------------------------------------------------

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def totp_enroll(request):
    device = getattr(request.user, "totp_device", None)
    if device is not None and device.confirmed_at is not None:
        return error_response(request, 409, "totp_already_enrolled",
                              "Two-factor authentication is already enrolled.")
    secret = new_totp_secret()
    TOTPDevice.objects.update_or_create(
        user=request.user,
        defaults={"secret_encrypted": encrypt_secret(secret), "confirmed_at": None})
    return Response({
        "secret": secret,
        "otpauthUrl": f"otpauth://totp/CivicAlert:{request.user.email}?secret={secret}&issuer=CivicAlert",
        "message": "Add this secret to your authenticator app, then confirm with a code.",
    })


@api_view(["POST"])
@permission_classes([IsAuthenticated])
@throttle_classes([AuthThrottle])
def totp_verify(request):
    device = getattr(request.user, "totp_device", None)
    if device is None:
        return error_response(request, 400, "totp_not_enrolled", "Enroll in two-factor authentication first.")
    if not verify_totp(decrypt_secret(device.secret_encrypted), request.data.get("code")):
        return error_response(request, 401, "invalid_code", "Authenticator code is invalid.")
    if device.confirmed_at is None:
        device.confirmed_at = timezone.now()
        device.save(update_fields=["confirmed_at"])
        audit(request.user, "auth.totp_enrolled", "user", request.user.id)
    token = getattr(request, "auth_token", None)
    if token is not None and not token.totp_verified:
        token.totp_verified = True
        token.save(update_fields=["totp_verified"])
    return Response({"message": "Two-factor authentication confirmed for this session."})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
@throttle_classes([AuthThrottle])
def totp_disable(request):
    if is_staff(request.user) and settings.REQUIRE_STAFF_2FA:
        return error_response(request, 403, "totp_required_for_staff",
                              "Staff accounts must keep two-factor authentication enabled.")
    if not _totp_ok(request.user, request.data.get("code")):
        return error_response(request, 401, "invalid_code", "Authenticator code is invalid.")
    request.user.totp_device.delete()
    audit(request.user, "auth.totp_disabled", "user", request.user.id)
    return Response({"message": "Two-factor authentication disabled."})
