"""Transactional report services: creation, status transitions, audit."""
from django.db import transaction
from django.utils import timezone

from .models import AuditLog, Report, ReportStatus, StatusEvent, Visibility
from .security import grid_snap, new_public_id, new_tracking_secret, sha256_hex

# Legal transition graph (PRD section 6). No auto-advance by elapsed time.
TRANSITIONS = {
    ReportStatus.SUBMITTED: {ReportStatus.UNDER_REVIEW, ReportStatus.REJECTED,
                             ReportStatus.DUPLICATE, ReportStatus.CLOSED_UNVERIFIED},
    ReportStatus.UNDER_REVIEW: {ReportStatus.IN_PROGRESS, ReportStatus.REJECTED,
                                ReportStatus.DUPLICATE, ReportStatus.CLOSED_UNVERIFIED},
    ReportStatus.IN_PROGRESS: {ReportStatus.RESOLVED, ReportStatus.UNDER_REVIEW,
                               ReportStatus.CLOSED_UNVERIFIED},
    ReportStatus.RESOLVED: {ReportStatus.REOPENED},
    ReportStatus.REOPENED: {ReportStatus.UNDER_REVIEW, ReportStatus.IN_PROGRESS,
                            ReportStatus.CLOSED_UNVERIFIED},
    ReportStatus.REJECTED: set(),
    ReportStatus.DUPLICATE: set(),
    ReportStatus.CLOSED_UNVERIFIED: {ReportStatus.REOPENED},
}


def audit(actor, action, target_type="", target_id="", details=None):
    return AuditLog.objects.create(
        actor=actor if getattr(actor, "is_authenticated", False) else None,
        action=action, target_type=target_type, target_id=str(target_id),
        details=details or {},
    )


@transaction.atomic
def create_report(*, category, description, lat, lng, state, reporter=None, **fields):
    """Creates a pending_review, unpublished report. Returns (report, secret);
    the plain tracking secret is returned once and never stored."""
    secret = new_tracking_secret()
    for _ in range(5):  # public_id collision retry (crypto-random, near-impossible)
        public_id = new_public_id()
        if not Report.objects.filter(public_id=public_id).exists():
            break
    report = Report.objects.create(
        public_id=public_id,
        reporter=reporter,
        category=category,
        description=description,
        precise_lat=lat, precise_lng=lng,
        public_lat=grid_snap(lat), public_lng=grid_snap(lng),
        state=state,
        status=ReportStatus.SUBMITTED,
        visibility=Visibility.PENDING_REVIEW,
        tracking_secret_hash=sha256_hex(secret),
        **fields,
    )
    StatusEvent.objects.create(
        report=report, event_type="created", to_status=ReportStatus.SUBMITTED,
        actor=reporter, actor_label="Reporter" if reporter else "Reporter (guest)",
        source_type="reporter", public_note="Report received by CivicAlert.",
        visibility="public",
    )
    audit(reporter, "report.created", "report", report.public_id,
          {"category": category.slug, "state": state, "is_demo": report.is_demo})
    return report, secret


class TransitionError(ValueError):
    pass


@transaction.atomic
def transition_report(report, *, to_status, actor, actor_label, source_type,
                      reason="", public_note="", private_note="",
                      visibility=None, evidence_media=None):
    """Append an immutable event and update the projected state atomically.
    in_progress/resolved require a recorded action/outcome (PRD section 6)."""
    if to_status not in TRANSITIONS.get(report.status, set()):
        raise TransitionError(f"Cannot move a report from {report.status} to {to_status}.")
    if to_status == ReportStatus.IN_PROGRESS and not (public_note or private_note):
        raise TransitionError("In Progress requires a documented activity note.")
    if to_status == ReportStatus.RESOLVED and not (public_note or evidence_media):
        raise TransitionError("Resolved requires an outcome note or evidence.")
    from_status = report.status
    report.status = to_status
    update_fields = ["status", "updated_at"]
    if visibility is not None:
        report.visibility = visibility
        update_fields.append("visibility")
        if visibility == Visibility.APPROVED and report.published_at is None:
            report.published_at = timezone.now()
            update_fields.append("published_at")
    report.save(update_fields=update_fields)
    event = StatusEvent.objects.create(
        report=report, event_type="status_change", from_status=from_status,
        to_status=to_status, actor=actor, actor_label=actor_label,
        source_type=source_type, reason=reason, public_note=public_note,
        private_note=private_note, evidence_media=evidence_media,
        visibility="public" if report.visibility == Visibility.APPROVED else "private",
    )
    audit(actor, "report.transition", "report", report.public_id,
          {"from": from_status, "to": to_status, "reason": reason})
    return event


@transaction.atomic
def set_visibility(report, *, visibility, actor, actor_label, source_type, reason=""):
    report.visibility = visibility
    fields = ["visibility", "updated_at"]
    if visibility == Visibility.APPROVED and report.published_at is None:
        report.published_at = timezone.now()
        fields.append("published_at")
    report.save(update_fields=fields)
    event = StatusEvent.objects.create(
        report=report, event_type="publication", to_status=report.status,
        actor=actor, actor_label=actor_label, source_type=source_type,
        reason=reason,
        public_note="Report published after moderation review." if visibility == Visibility.APPROVED else "",
        visibility="public" if visibility == Visibility.APPROVED else "private",
    )
    audit(actor, "report.visibility", "report", report.public_id,
          {"visibility": visibility, "reason": reason})
    return event
