"""Notification fan-out with honest delivery states (slice 5).

In-app rows are delivered immediately. Email is sent only when SMTP is
configured; WhatsApp/SMS have no configured provider by default. Every
unconfigured channel is recorded as skipped_unconfigured — never faked sent.
"""
from django.conf import settings
from django.core.mail import EmailMessage, send_mail

from .launch import unsubscribe_url
from .models import EmailSuppression, Notification, Role, RoleAssignment


def _email_row(report, kind, title, body, recipient_user=None, contact=""):
    email = ""
    if recipient_user is not None and recipient_user.email:
        email = recipient_user.email
    elif "@" in (contact or ""):
        email = contact.strip()
    if not email:
        return None
    if not settings.EMAIL_CONFIGURED:
        state = "skipped_unconfigured"
    else:
        try:
            send_mail(title, body, settings.DEFAULT_FROM_EMAIL, [email], fail_silently=False)
            state = "sent"
        except Exception:
            state = "failed"
    return Notification.objects.create(
        recipient=recipient_user, recipient_contact=email, report=report, kind=kind,
        channel="email", title=title, body=body, delivery_state=state)


def _messaging_rows(report, kind, title, body, recipient_user=None, contact=""):
    phone = ""
    if recipient_user is not None and getattr(recipient_user, "phone", ""):
        phone = recipient_user.phone
    elif contact and "@" not in contact:
        phone = contact.strip()
    if not phone:
        return []
    rows = []
    for channel, configured in (("whatsapp", settings.WHATSAPP_CONFIGURED),
                                ("sms", settings.SMS_CONFIGURED)):
        # No provider integration is wired: even with env vars present we do
        # not claim delivery until an approved provider adapter lands.
        rows.append(Notification.objects.create(
            recipient=recipient_user, recipient_contact=phone, report=report, kind=kind,
            channel=channel, title=title, body=body,
            delivery_state="skipped_unconfigured"))
    return rows


def notify_reporter(report, kind, title, body):
    rows = []
    if report.reporter_id:
        rows.append(Notification.objects.create(
            recipient_id=report.reporter_id, report=report, kind=kind, channel="in_app",
            title=title, body=body, delivery_state="delivered_in_app"))
    email = _email_row(report, kind, title, body,
                       recipient_user=report.reporter,
                       contact=report.reporter_contact_private)
    if email:
        rows.append(email)
    rows += _messaging_rows(report, kind, title, body,
                            recipient_user=report.reporter,
                            contact=report.reporter_contact_private)
    return rows


def notify_users(users, report, kind, title, body):
    seen, rows = set(), []
    for user in users:
        if user is None or user.id in seen:
            continue
        seen.add(user.id)
        rows.append(Notification.objects.create(
            recipient=user, report=report, kind=kind, channel="in_app",
            title=title, body=body, delivery_state="delivered_in_app"))
    return rows


def scoped_moderators(report):
    users = []
    for a in RoleAssignment.objects.filter(
            is_active=True, role__in=(Role.MODERATOR, Role.ADMIN)).select_related("user"):
        if a.covers(report.state, report.lga, report.category_id):
            users.append(a.user)
    return users


def assigned_officers(report):
    users = []
    if report.assigned_to_id:
        users.append(report.assigned_to)
    if report.assigned_organization_id:
        for a in RoleAssignment.objects.filter(
                is_active=True, role=Role.AGENCY_OFFICER,
                organization_id=report.assigned_organization_id).select_related("user"):
            users.append(a.user)
    return users


# --- Marketing email (consent + suppression gated) ---------------------------
# Transactional report notifications above are NOT marketing and are never
# gated on marketing consent. This sender is the only marketing path: it
# refuses without explicit consent, refuses suppressed addresses, and
# refuses while email or the public API base URL (unsubscribe links) is
# unconfigured. Every sent message carries RFC 8058 one-click headers.

def send_marketing_email(user, subject, body):
    """Returns a state string: sent | refused_no_recipient |
    refused_no_consent | refused_suppressed | skipped_unconfigured |
    failed. Never raises for a refusal; never fakes a send."""
    if user is None or not getattr(user, "email", ""):
        return "refused_no_recipient"
    if not getattr(user, "marketing_email_consent", False):
        return "refused_no_consent"
    email = user.email.strip().lower()
    if EmailSuppression.objects.filter(email=email).exists():
        return "refused_suppressed"
    url = unsubscribe_url(email, user.id)
    if not settings.EMAIL_CONFIGURED or not url:
        return "skipped_unconfigured"
    text = body if url in body else (
        f"{body}\n\n--\nYou are receiving this because you opted in to "
        f"CivicAlert updates. Unsubscribe: {url}\n")
    message = EmailMessage(
        subject=str(subject)[:200], body=text,
        from_email=settings.DEFAULT_FROM_EMAIL, to=[email],
        headers={
            "List-Unsubscribe": f"<{url}>",
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        })
    try:
        message.send(fail_silently=False)
    except Exception:
        return "failed"
    return "sent"
