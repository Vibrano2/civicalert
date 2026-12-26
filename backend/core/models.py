"""CivicAlert data model (schema doc 04, slices 1-2).

Privacy invariants:
- Precise location, reporter contact/name and the tracking-secret hash live
  only on Report; the public projection (core.projections) never reads them.
- StatusEvent and AuditLog are append-only (save/delete of existing rows
  raise). Corrections are new events, never edits.
- Demo rows carry is_demo=True and are excluded from public lists/counts
  unless explicitly requested, always labelled.
"""
import uuid

from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Email is the login identifier; username mirrors the lowercased email."""

    email = models.EmailField(unique=True)
    display_name = models.CharField(max_length=120, blank=True)
    phone = models.CharField(max_length=32, blank=True)  # private, never public
    email_verified_at = models.DateTimeField(null=True, blank=True)
    # Marketing consent is opt-in only (unchecked by default at register).
    # Transactional report notifications are separate and never gated on
    # these flags; marketing mail additionally honours EmailSuppression.
    marketing_email_consent = models.BooleanField(default=False)
    marketing_consent_at = models.DateTimeField(null=True, blank=True)
    phone_consent = models.BooleanField(default=False)
    phone_consent_at = models.DateTimeField(null=True, blank=True)
    # Sanitized utm_*/landing/referrer only (core.launch.sanitize_attribution).
    attribution = models.JSONField(default=dict, blank=True)

    def __str__(self):
        return self.email


class EmailSuppression(models.Model):
    """Do-not-email list for marketing mail. A row here (from one-click
    unsubscribe or manual suppression) blocks marketing sends even if the
    user later re-consents, until an operator removes it deliberately."""

    email = models.EmailField(unique=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                             on_delete=models.SET_NULL,
                             related_name="email_suppressions")
    reason = models.CharField(max_length=200, blank=True)
    source = models.CharField(max_length=40, default="unsubscribe")
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        self.email = (self.email or "").strip().lower()
        return super().save(*args, **kwargs)


class Role(models.TextChoices):
    REPORTER = "reporter", "Reporter"
    MODERATOR = "moderator", "Moderator"
    AGENCY_OFFICER = "agency_officer", "Agency officer"
    ADMIN = "admin", "Admin"


STAFF_ROLES = (Role.MODERATOR, Role.AGENCY_OFFICER, Role.ADMIN)


class Organization(models.Model):
    name = models.CharField(max_length=200)
    org_type = models.CharField(max_length=80, blank=True)
    # Never "partner"/"verified" without evidence (PRD truth table).
    partnership_status = models.CharField(max_length=40, default="not_partnered")
    jurisdiction_state = models.CharField(max_length=80, blank=True)
    jurisdiction_lga = models.CharField(max_length=120, blank=True)
    verified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class Category(models.Model):
    slug = models.SlugField(unique=True)
    label = models.CharField(max_length=120)
    phase = models.PositiveSmallIntegerField(default=1)
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ["phase", "label"]


# Phase 1 taxonomy (PRD section 4): five environmental categories + other.
PHASE1_CATEGORIES = [
    ("illegal-dumping", "Illegal waste dumping"),
    ("blocked-drainage", "Blocked drainage"),
    ("flooding", "Flooding"),
    ("sewage-overflow", "Sewage / sanitation overflow"),
    ("water-pollution", "Water pollution"),
    ("other-environmental", "Other environmental hazard"),
]


class RoleAssignment(models.Model):
    """Scoped role grant. Empty state = nationwide; empty LGA = whole state;
    empty categories = all categories inside the geographic scope."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="role_assignments")
    role = models.CharField(max_length=32, choices=Role.choices)
    organization = models.ForeignKey(Organization, null=True, blank=True, on_delete=models.SET_NULL)
    scope_state = models.CharField(max_length=80, blank=True)
    scope_lga = models.CharField(max_length=120, blank=True)
    categories = models.ManyToManyField(Category, blank=True, related_name="role_assignments")
    is_active = models.BooleanField(default=True)
    granted_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                   on_delete=models.SET_NULL, related_name="grants_made")
    created_at = models.DateTimeField(auto_now_add=True)
    revoked_at = models.DateTimeField(null=True, blank=True)

    def covers(self, state, lga, category_id):
        if self.scope_state and self.scope_state.lower() != (state or "").lower():
            return False
        if self.scope_lga and self.scope_lga.lower() != (lga or "").lower():
            return False
        cat_ids = list(self.categories.values_list("id", flat=True))
        if cat_ids and category_id not in cat_ids:
            return False
        return True


class ReportStatus(models.TextChoices):
    SUBMITTED = "submitted", "Submitted"
    UNDER_REVIEW = "under_review", "Under review"
    IN_PROGRESS = "in_progress", "In progress"
    RESOLVED = "resolved", "Resolved"
    REJECTED = "rejected", "Rejected"
    DUPLICATE = "duplicate", "Duplicate"
    REOPENED = "reopened", "Reopened"
    CLOSED_UNVERIFIED = "closed_unverified", "Closed - unverified"


class Visibility(models.TextChoices):
    PENDING_REVIEW = "pending_review", "Pending review"
    APPROVED = "approved", "Approved (public)"
    REJECTED = "rejected", "Rejected"
    HIDDEN = "hidden", "Hidden"


class Report(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    public_id = models.CharField(max_length=32, unique=True, db_index=True)
    reporter = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                 on_delete=models.SET_NULL, related_name="reports")
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="reports")
    title = models.CharField(max_length=200, blank=True)
    description = models.TextField()
    # Private precise location; public_* is the grid-snapped projection input.
    precise_lat = models.DecimalField(max_digits=10, decimal_places=7)
    precise_lng = models.DecimalField(max_digits=10, decimal_places=7)
    public_lat = models.DecimalField(max_digits=10, decimal_places=7)
    public_lng = models.DecimalField(max_digits=10, decimal_places=7)
    state = models.CharField(max_length=80)
    lga = models.CharField(max_length=120, blank=True)
    address_private = models.CharField(max_length=300, blank=True)
    location_source = models.CharField(max_length=32, default="manual_pin")
    postcode_raw = models.CharField(max_length=32, blank=True)
    # NIPOST not integrated: never "verified" until the gated adapter lands.
    postcode_status = models.CharField(max_length=32, default="not_checked")
    status = models.CharField(max_length=32, choices=ReportStatus.choices, default=ReportStatus.SUBMITTED)
    visibility = models.CharField(max_length=32, choices=Visibility.choices, default=Visibility.PENDING_REVIEW)
    hide_public_name = models.BooleanField(default=True)
    reporter_name_private = models.CharField(max_length=120, blank=True)
    reporter_contact_private = models.CharField(max_length=200, blank=True)
    tracking_secret_hash = models.CharField(max_length=64)  # SHA-256 hex, secret shown once
    consent_version = models.CharField(max_length=32, blank=True)
    # Moderation redaction: when set, the public projection uses these
    # instead of the reporter's original title/description.
    public_title = models.CharField(max_length=200, blank=True)
    public_description = models.TextField(blank=True)
    location_precision = models.CharField(max_length=16, default="grid")  # grid|coarse|hidden
    canonical_report = models.ForeignKey("self", null=True, blank=True,
                                         on_delete=models.SET_NULL, related_name="duplicates")
    assigned_organization = models.ForeignKey(Organization, null=True, blank=True,
                                              on_delete=models.SET_NULL, related_name="assigned_reports")
    assigned_to = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                    on_delete=models.SET_NULL, related_name="reports_assigned_to_me")
    moderated_at = models.DateTimeField(null=True, blank=True)
    idempotency_key = models.CharField(max_length=128, null=True, blank=True, unique=True)
    is_demo = models.BooleanField(default=False, db_index=True)
    published_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["visibility", "is_demo", "-created_at"])]


class ReportMedia(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    report = models.ForeignKey(Report, on_delete=models.CASCADE, related_name="media")
    # Relative path under PRIVATE_MEDIA_ROOT; file is the EXIF-stripped
    # re-encode. The original upload is never retained.
    private_path = models.CharField(max_length=300)
    content_type = models.CharField(max_length=64)
    size_bytes = models.PositiveIntegerField()
    sha256 = models.CharField(max_length=64)
    moderation_status = models.CharField(max_length=32, default="pending")  # pending|approved|rejected
    moderation_reason = models.CharField(max_length=300, blank=True)
    moderated_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                     on_delete=models.SET_NULL, related_name="media_moderated")
    moderated_at = models.DateTimeField(null=True, blank=True)
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True)


class ImmutableModel(models.Model):
    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        if self.pk and type(self).objects.filter(pk=self.pk).exists():
            raise ValueError(f"{type(self).__name__} is append-only; create a new row instead of editing.")
        return super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise ValueError(f"{type(self).__name__} is append-only and cannot be deleted.")


class StatusEvent(ImmutableModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    report = models.ForeignKey(Report, on_delete=models.CASCADE, related_name="events")
    event_type = models.CharField(max_length=64)  # created|status_change|publication|note
    from_status = models.CharField(max_length=32, blank=True)
    to_status = models.CharField(max_length=32, blank=True)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    actor_label = models.CharField(max_length=160)
    # system | civicalert_moderator | verified_agency | reporter
    source_type = models.CharField(max_length=40, default="system")
    public_note = models.TextField(blank=True)
    private_note = models.TextField(blank=True)
    reason = models.CharField(max_length=300, blank=True)
    visibility = models.CharField(max_length=16, default="public")  # public|private
    evidence_media = models.ForeignKey(ReportMedia, null=True, blank=True, on_delete=models.SET_NULL)
    occurred_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["occurred_at", "id"]


class AuditLog(ImmutableModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    action = models.CharField(max_length=80)
    target_type = models.CharField(max_length=80, blank=True)
    target_id = models.CharField(max_length=80, blank=True)
    details = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class AuthToken(models.Model):
    """Opaque bearer token for web + mobile. Only the SHA-256 hash is stored;
    the plain token is returned once at login. Revocable per device."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="auth_tokens")
    key_hash = models.CharField(max_length=64, unique=True, db_index=True)
    prefix = models.CharField(max_length=12)
    device_label = models.CharField(max_length=120, blank=True)
    totp_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    last_used_at = models.DateTimeField(null=True, blank=True)
    revoked_at = models.DateTimeField(null=True, blank=True)


class EmailOTP(models.Model):
    email = models.EmailField(db_index=True)
    purpose = models.CharField(max_length=32, default="verify")  # verify|login
    code_hash = models.CharField(max_length=64)
    attempts = models.PositiveSmallIntegerField(default=0)
    consumed_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)


class TOTPDevice(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="totp_device")
    secret_encrypted = models.TextField()  # Fernet, key derived from SECRET_KEY
    confirmed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


# --- Slices 3-9: moderation / agency / notifications / intake ----------------

class ReportAssignment(models.Model):
    """Internal routing of a report to an organisation/officer. This is NOT
    verified agency delivery or acknowledgement (PRD truth table); handoff
    claims require separate evidence, which is not modelled as faked here."""

    report = models.ForeignKey(Report, on_delete=models.CASCADE, related_name="assignments")
    organization = models.ForeignKey(Organization, null=True, blank=True,
                                     on_delete=models.SET_NULL, related_name="report_assignments")
    assigned_to = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                    on_delete=models.SET_NULL, related_name="assigned_reports")
    assigned_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                    on_delete=models.SET_NULL, related_name="assignments_made")
    reason = models.CharField(max_length=300)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    superseded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]


class FollowUpRequest(models.Model):
    report = models.ForeignKey(Report, on_delete=models.CASCADE, related_name="follow_ups")
    requested_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                     on_delete=models.SET_NULL, related_name="follow_ups")
    # SHA-256 of "user:<id>" or "ip:<addr>"; raw IP is never stored.
    identity_hash = models.CharField(max_length=64, db_index=True)
    reason = models.CharField(max_length=500, blank=True)
    status = models.CharField(max_length=32, default="open")  # open|handled
    handled_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                   on_delete=models.SET_NULL, related_name="follow_ups_handled")
    handled_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class ModerationFlag(models.Model):
    report = models.ForeignKey(Report, on_delete=models.CASCADE, related_name="flags")
    flagged_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                   on_delete=models.SET_NULL, related_name="flags_made")
    identity_hash = models.CharField(max_length=64, db_index=True)
    reason = models.CharField(max_length=80)  # inaccurate|abusive|personal_data|spam|other
    details = models.CharField(max_length=500, blank=True)
    status = models.CharField(max_length=32, default="open")  # open|dismissed|actioned
    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                    on_delete=models.SET_NULL, related_name="flags_reviewed")
    review_reason = models.CharField(max_length=300, blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class Notification(models.Model):
    """One row per channel attempt. delivery_state is honest:
    delivered_in_app | sent | skipped_unconfigured | failed. Never 'sent'
    unless the configured provider actually accepted it."""

    recipient = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                  on_delete=models.CASCADE, related_name="notifications")
    recipient_contact = models.CharField(max_length=200, blank=True)  # private
    report = models.ForeignKey(Report, null=True, blank=True,
                               on_delete=models.CASCADE, related_name="notifications")
    kind = models.CharField(max_length=64)
    channel = models.CharField(max_length=32, default="in_app")  # in_app|email|whatsapp|sms
    title = models.CharField(max_length=200)
    body = models.TextField(blank=True)
    delivery_state = models.CharField(max_length=32, default="delivered_in_app")
    read_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class PilotRequest(models.Model):
    """Agency pilot intake. Submitting NEVER provisions access or grants a
    role; onboarding is a separate verified admin decision."""

    organization_name = models.CharField(max_length=200)
    organization_type = models.CharField(max_length=80, blank=True)
    contact_name = models.CharField(max_length=120)
    contact_email = models.EmailField()
    contact_phone = models.CharField(max_length=32, blank=True)
    state = models.CharField(max_length=80, blank=True)
    lga = models.CharField(max_length=120, blank=True)
    message = models.TextField(blank=True)
    status = models.CharField(max_length=32, default="new")  # new|read|responded|closed
    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                    on_delete=models.SET_NULL, related_name="pilot_requests_reviewed")
    response_note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]


class ContactMessage(models.Model):
    name = models.CharField(max_length=120)
    email = models.EmailField()
    subject = models.CharField(max_length=200, blank=True)
    message = models.TextField()
    status = models.CharField(max_length=32, default="new")  # new|read|responded|closed
    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                    on_delete=models.SET_NULL, related_name="contact_messages_reviewed")
    response_note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]


class PostcodeLookup(models.Model):
    input_code = models.CharField(max_length=32)
    verification_status = models.CharField(max_length=32, default="unavailable")
    provider = models.CharField(max_length=40, default="nipost")
    checked_at = models.DateTimeField(auto_now_add=True)
