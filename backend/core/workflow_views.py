"""Slices 3-9: moderation, agency dashboard, tracking/notifications,
abuse prevention, NIPOST seam, pilot/contact intake, analytics/audit.

Invariants: scoped staff only see/act inside scope; agency officers only see
reports assigned to them/their organisation; publishing never auto-approves
pending media; internal assignment is never claimed as agency delivery;
unconfigured channels/providers fail closed and are recorded honestly.
"""
import statistics
from decimal import Decimal
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from .errors import error_response
from .launch import turnstile_gate
from .media import MediaValidationError, process_and_store
from .models import (AuditLog, ContactMessage, FollowUpRequest, ModerationFlag,
                     Notification, Organization, PilotRequest, PostcodeLookup,
                     Report, ReportAssignment, ReportMedia, ReportStatus, Role,
                     RoleAssignment, StatusEvent, Visibility)
from .nipost import NipostUnavailable, adapter as nipost_adapter
from .notifications import (assigned_officers, notify_reporter, notify_users,
                            scoped_moderators)
from .projections import staff_projection
from .scope import (active_assignments, is_nationwide_admin,
                    scoped_reports_queryset, staff_can_access)
from .security import sha256_hex, verify_tracking_secret
from .services import TransitionError, audit, set_visibility, transition_report
from .views import _authed, _paginate, staff_gate

User = get_user_model()
MODERATOR_ROLES = (Role.MODERATOR, Role.ADMIN)


class FollowUpThrottle(ScopedRateThrottle):
    scope = "follow_up"


class FlagThrottle(ScopedRateThrottle):
    scope = "flag"


class PilotContactThrottle(ScopedRateThrottle):
    scope = "pilot_contact"


class PostcodeThrottle(ScopedRateThrottle):
    scope = "postcode"


def _reason(request):
    return str(request.data.get("reason", "")).strip()[:300]


def _require_reason(request):
    if not _reason(request):
        return error_response(request, 400, "reason_required",
                              "A reason is required and is audit-logged.")
    return None


def _moderator_report(request, public_id):
    """(report, error) for moderator/admin scoped access."""
    gate = staff_gate(request)
    if gate:
        return None, gate
    report = get_object_or_404(
        Report.objects.select_related("category", "canonical_report",
                                      "assigned_organization", "assigned_to")
        .prefetch_related("media", "events"), public_id=public_id)
    if not staff_can_access(request.user, report, roles=MODERATOR_ROLES):
        return None, error_response(request, 404, "not_found",
                                    "Report not found in your moderation scope.")
    return report, None


def _agency_assignments(user):
    return [a for a in active_assignments(user) if a.role == Role.AGENCY_OFFICER]


def _agency_can_access(user, report):
    """Assigned to the officer or their organisation, inside role scope."""
    for a in _agency_assignments(user):
        if not a.covers(report.state, report.lga, report.category_id):
            continue
        if report.assigned_to_id == user.id:
            return True
        if a.organization_id and report.assigned_organization_id == a.organization_id:
            return True
    return False


def _agency_report(request, public_id):
    gate = staff_gate(request)
    if gate:
        return None, gate
    if not _agency_assignments(request.user):
        return None, error_response(request, 403, "agency_required",
                                    "Agency officer role required.")
    report = get_object_or_404(
        Report.objects.select_related("category", "assigned_organization")
        .prefetch_related("media", "events"), public_id=public_id)
    if not _agency_can_access(request.user, report):
        return None, error_response(request, 404, "not_found",
                                    "Report is not assigned to you or your organisation.")
    return report, None


def _admin_gate(request):
    gate = staff_gate(request)
    if gate:
        return gate
    if not any(a.role == Role.ADMIN for a in active_assignments(request.user)):
        return error_response(request, 403, "admin_required", "Admin role required.")
    return None


def _identity_hash(request):
    user = _authed(request)
    if user is not None:
        return sha256_hex(f"user:{user.id}")
    forwarded = request.headers.get("X-Forwarded-For", "")
    ip = forwarded.split(",")[0].strip() or request.META.get("REMOTE_ADDR", "")
    return sha256_hex(f"ip:{ip}")


def _event(report, actor, actor_label, source_type, event_type, reason="",
           public_note="", private_note="", visibility="private", to_status=None):
    return StatusEvent.objects.create(
        report=report, event_type=event_type, from_status=report.status,
        to_status=to_status or report.status, actor=actor, actor_label=actor_label,
        source_type=source_type, reason=reason, public_note=public_note,
        private_note=private_note, visibility=visibility)


# --- Slice 3: moderation ------------------------------------------------------

@api_view(["GET"])
def moderation_queue(request):
    gate = staff_gate(request)
    if gate:
        return gate
    if not any(a.role in MODERATOR_ROLES for a in active_assignments(request.user)):
        return error_response(request, 403, "moderator_required",
                              "Moderator or admin role required.")
    # Scope union restricted to moderator/admin assignments.
    qs = Report.objects.filter(is_demo=False)
    if any(a.role in MODERATOR_ROLES and not a.scope_state and not a.scope_lga
           and not a.categories.exists() for a in active_assignments(request.user)):
        combined = Q()
    else:
        combined = Q(pk__in=[])
    for a in active_assignments(request.user):
        if a.role not in MODERATOR_ROLES:
            continue
        q = Q()
        if a.scope_state:
            q &= Q(state__iexact=a.scope_state)
        if a.scope_lga:
            q &= Q(lga__iexact=a.scope_lga)
        cat_ids = list(a.categories.values_list("id", flat=True))
        if cat_ids:
            q &= Q(category_id__in=cat_ids)
        combined |= q
    qs = (qs.filter(combined).select_related("category", "assigned_organization")
          .prefetch_related("media", "events"))
    if request.query_params.get("visibility"):
        qs = qs.filter(visibility=request.query_params["visibility"])
    if request.query_params.get("status"):
        qs = qs.filter(status=request.query_params["status"])
    if request.query_params.get("flagged") == "1":
        qs = qs.filter(flags__status="open").distinct()
    return Response(_paginate(request, [staff_projection(r) for r in qs[:500]]))


@api_view(["GET"])
def moderation_detail(request, public_id):
    report, err = _moderator_report(request, public_id)
    if err:
        return err
    audit(request.user, "moderation.view", "report", report.public_id)
    data = staff_projection(report)
    data["flags"] = [_flag_payload(f) for f in report.flags.all()[:50]]
    data["followUps"] = [_follow_up_payload(f) for f in report.follow_ups.all()[:50]]
    data["assignments"] = [_assignment_payload(a) for a in report.assignments.all()[:20]]
    return Response(data)


@api_view(["POST"])
def moderation_redact(request, public_id):
    report, err = _moderator_report(request, public_id)
    if err:
        return err
    err = _require_reason(request)
    if err:
        return err
    changed = []
    if "title" in request.data:
        report.public_title = str(request.data.get("title") or "")[:200]
        changed.append("title")
    if "description" in request.data:
        report.public_description = str(request.data.get("description") or "")[:4000]
        changed.append("description")
    if "locationPrecision" in request.data:
        precision = request.data.get("locationPrecision")
        if precision not in ("grid", "coarse", "hidden"):
            return error_response(request, 400, "invalid_precision",
                                  "locationPrecision must be grid, coarse or hidden.")
        report.location_precision = precision
        changed.append("locationPrecision")
    if "hidePublicName" in request.data:
        report.hide_public_name = bool(request.data.get("hidePublicName"))
        changed.append("hidePublicName")
    if not changed:
        return error_response(request, 400, "invalid_input", "Nothing to redact.")
    with transaction.atomic():
        report.save()
        _event(report, request.user, "CivicAlert moderator", "civicalert_moderator",
               "redaction", reason=_reason(request),
               private_note=f"Redacted for publication: {', '.join(changed)}.")
        audit(request.user, "moderation.redact", "report", report.public_id,
              {"fields": changed, "reason": _reason(request)})
    return Response(staff_projection(report))


@api_view(["POST"])
def moderation_media(request, public_id, media_id):
    report, err = _moderator_report(request, public_id)
    if err:
        return err
    err = _require_reason(request)
    if err:
        return err
    decision = request.data.get("decision")
    if decision not in ("approved", "rejected"):
        return error_response(request, 400, "invalid_decision",
                              "decision must be approved or rejected.")
    media = get_object_or_404(ReportMedia, id=media_id, report=report)
    with transaction.atomic():
        media.moderation_status = decision
        media.moderation_reason = _reason(request)
        media.moderated_by = request.user
        media.moderated_at = timezone.now()
        media.save(update_fields=["moderation_status", "moderation_reason",
                                  "moderated_by", "moderated_at"])
        _event(report, request.user, "CivicAlert moderator", "civicalert_moderator",
               "media_moderation", reason=_reason(request),
               private_note=f"Media {media.id} {decision}.")
        audit(request.user, "moderation.media", "report", report.public_id,
              {"media": str(media.id), "decision": decision, "reason": _reason(request)})
    return Response({"id": str(media.id), "moderationStatus": decision})


@api_view(["POST"])
def moderation_approve(request, public_id):
    report, err = _moderator_report(request, public_id)
    if err:
        return err
    err = _require_reason(request)
    if err:
        return err
    pending = report.media.filter(moderation_status="pending").count()
    if pending:
        return error_response(
            request, 409, "pending_media_moderation",
            f"{pending} photo(s) still await explicit media moderation. "
            "Publishing never auto-approves pending media.")
    with transaction.atomic():
        set_visibility(report, visibility=Visibility.APPROVED, actor=request.user,
                       actor_label="CivicAlert moderator",
                       source_type="civicalert_moderator", reason=_reason(request))
        if report.moderated_at is None:
            report.moderated_at = timezone.now()
            report.save(update_fields=["moderated_at", "updated_at"])
        audit(request.user, "moderation.approve", "report", report.public_id,
              {"reason": _reason(request)})
    notify_reporter(report, "moderation_decision", "Your report was published",
                    f"Report {report.public_id} passed moderation and is now public "
                    "with an approximate location.")
    report.refresh_from_db()
    return Response(staff_projection(report))


@api_view(["POST"])
def moderation_reject(request, public_id):
    report, err = _moderator_report(request, public_id)
    if err:
        return err
    err = _require_reason(request)
    if err:
        return err
    try:
        with transaction.atomic():
            if report.status in (ReportStatus.SUBMITTED, ReportStatus.UNDER_REVIEW):
                transition_report(
                    report, to_status=ReportStatus.REJECTED, actor=request.user,
                    actor_label="CivicAlert moderator", source_type="civicalert_moderator",
                    reason=_reason(request), visibility=Visibility.REJECTED)
            else:
                set_visibility(report, visibility=Visibility.REJECTED, actor=request.user,
                               actor_label="CivicAlert moderator",
                               source_type="civicalert_moderator", reason=_reason(request))
            if report.moderated_at is None:
                report.moderated_at = timezone.now()
                report.save(update_fields=["moderated_at", "updated_at"])
            audit(request.user, "moderation.reject", "report", report.public_id,
                  {"reason": _reason(request)})
    except TransitionError as exc:
        return error_response(request, 409, "invalid_transition", str(exc))
    notify_reporter(report, "moderation_decision", "Your report was not published",
                    f"Report {report.public_id} was not published after moderation "
                    f"review. Reason recorded: {_reason(request)}")
    report.refresh_from_db()
    return Response(staff_projection(report))


@api_view(["POST"])
def moderation_merge(request, public_id):
    report, err = _moderator_report(request, public_id)
    if err:
        return err
    err = _require_reason(request)
    if err:
        return err
    canonical_id = str(request.data.get("canonicalPublicId", "")).strip()
    if not canonical_id or canonical_id == report.public_id:
        return error_response(request, 400, "invalid_canonical",
                              "Choose a different canonical report.")
    canonical = Report.objects.filter(public_id=canonical_id).first()
    if canonical is None or not staff_can_access(request.user, canonical, roles=MODERATOR_ROLES):
        return error_response(request, 404, "not_found",
                              "Canonical report not found in your moderation scope.")
    if canonical.status == ReportStatus.DUPLICATE or canonical.is_demo != report.is_demo:
        return error_response(request, 409, "invalid_canonical",
                              "Canonical report cannot itself be a duplicate or demo-mismatched.")
    with transaction.atomic():
        from_status = report.status
        report.canonical_report = canonical
        report.status = ReportStatus.DUPLICATE
        report.visibility = Visibility.HIDDEN
        if report.moderated_at is None:
            report.moderated_at = timezone.now()
        report.save()
        StatusEvent.objects.create(
            report=report, event_type="duplicate_merge", from_status=from_status,
            to_status=ReportStatus.DUPLICATE, actor=request.user,
            actor_label="CivicAlert moderator", source_type="civicalert_moderator",
            reason=_reason(request), visibility="private",
            private_note=f"Merged into canonical report {canonical.public_id}.")
        audit(request.user, "moderation.merge", "report", report.public_id,
              {"canonical": canonical.public_id, "reason": _reason(request)})
    notify_reporter(report, "moderation_decision", "Your report was merged",
                    f"Report {report.public_id} duplicates {canonical.public_id} "
                    "and was merged into it.")
    return Response(staff_projection(report))


@api_view(["GET", "POST"])
def organizations(request):
    if request.method == "GET":
        gate = staff_gate(request)
        if gate:
            return gate
        rows = Organization.objects.all().order_by("name")[:200]
        return Response({"results": [_org_payload(o) for o in rows]})
    err = _admin_gate(request)
    if err:
        return err
    name = str(request.data.get("name", "")).strip()[:200]
    if not name:
        return error_response(request, 400, "invalid_input", "Organisation name is required.")
    org = Organization.objects.create(
        name=name, org_type=str(request.data.get("orgType", ""))[:80],
        jurisdiction_state=str(request.data.get("jurisdictionState", ""))[:80],
        jurisdiction_lga=str(request.data.get("jurisdictionLga", ""))[:120])
    # partnership_status stays not_partnered until verified evidence exists.
    audit(request.user, "organization.created", "organization", org.id, {"name": name})
    return Response(_org_payload(org), status=201)


def _org_payload(org):
    return {"id": org.id, "name": org.name, "orgType": org.org_type,
            "partnershipStatus": org.partnership_status,
            "jurisdictionState": org.jurisdiction_state,
            "jurisdictionLga": org.jurisdiction_lga}


def _assignment_payload(a):
    return {"id": a.id, "organization": _org_payload(a.organization) if a.organization_id else None,
            "assignedToId": a.assigned_to_id, "reason": a.reason, "isActive": a.is_active,
            "createdAt": a.created_at.isoformat(),
            "handoffNote": "Internal routing only; not verified agency delivery or acknowledgement."}


@api_view(["POST"])
def moderation_assign(request, public_id):
    report, err = _moderator_report(request, public_id)
    if err:
        return err
    err = _require_reason(request)
    if err:
        return err
    org = None
    if request.data.get("organizationId"):
        org = Organization.objects.filter(id=request.data["organizationId"]).first()
        if org is None:
            return error_response(request, 404, "organization_not_found", "Organisation not found.")
    officer = None
    if request.data.get("assignedToEmail"):
        officer = User.objects.filter(
            email=str(request.data["assignedToEmail"]).strip().lower()).first()
        if officer is None or not _agency_assignments(officer):
            return error_response(request, 400, "invalid_officer",
                                  "Assignee must be an existing agency officer account.")
    if org is None and officer is None:
        return error_response(request, 400, "invalid_input",
                              "Provide organizationId and/or assignedToEmail.")
    with transaction.atomic():
        report.assignments.filter(is_active=True).update(
            is_active=False, superseded_at=timezone.now())
        assignment = ReportAssignment.objects.create(
            report=report, organization=org, assigned_to=officer,
            assigned_by=request.user, reason=_reason(request))
        report.assigned_organization = org
        report.assigned_to = officer
        report.save(update_fields=["assigned_organization", "assigned_to", "updated_at"])
        _event(report, request.user, "CivicAlert moderator", "civicalert_moderator",
               "assignment", reason=_reason(request),
               private_note="Routed internally to "
                            f"{org.name if org else officer.email}. This is not verified "
                            "agency delivery or acknowledgement.")
        audit(request.user, "moderation.assign", "report", report.public_id,
              {"organizationId": org.id if org else None,
               "assignedToId": officer.id if officer else None, "reason": _reason(request)})
    notify_users(assigned_officers(report), report, "assignment",
                 "Report assigned to your organisation",
                 f"Report {report.public_id} was routed to you in CivicAlert.")
    return Response(_assignment_payload(assignment), status=201)


# --- Slice 4: agency dashboard --------------------------------------------------

@api_view(["GET"])
def agency_queue(request):
    gate = staff_gate(request)
    if gate:
        return gate
    if not _agency_assignments(request.user):
        return error_response(request, 403, "agency_required", "Agency officer role required.")
    org_ids = [a.organization_id for a in _agency_assignments(request.user) if a.organization_id]
    qs = (Report.objects.filter(is_demo=False)
          .filter(Q(assigned_to=request.user) | Q(assigned_organization_id__in=org_ids))
          .select_related("category", "assigned_organization")
          .prefetch_related("media", "events"))
    # Still enforce each assignment's geographic/category scope.
    qs = scoped_reports_queryset(request.user, qs)
    if request.query_params.get("status"):
        qs = qs.filter(status=request.query_params["status"])
    return Response(_paginate(request, [staff_projection(r) for r in qs[:500]]))


@api_view(["GET"])
def agency_detail(request, public_id):
    report, err = _agency_report(request, public_id)
    if err:
        return err
    audit(request.user, "agency.view", "report", report.public_id)
    data = staff_projection(report)
    data["followUps"] = [_follow_up_payload(f) for f in report.follow_ups.all()[:50]]
    return Response(data)


AGENCY_TRANSITIONS = {ReportStatus.UNDER_REVIEW, ReportStatus.IN_PROGRESS,
                      ReportStatus.RESOLVED, ReportStatus.CLOSED_UNVERIFIED}


@api_view(["POST"])
def agency_transition(request, public_id):
    report, err = _agency_report(request, public_id)
    if err:
        return err
    if "visibility" in request.data:
        return error_response(request, 403, "moderator_required",
                              "Agency officers cannot publish, unpublish or moderate reports.")
    err = _require_reason(request)
    if err:
        return err
    to_status = request.data.get("toStatus")
    if to_status not in AGENCY_TRANSITIONS:
        return error_response(request, 400, "invalid_transition_target",
                              "Agency officers may move reports to under_review, "
                              "in_progress, resolved or closed_unverified.")
    if to_status == ReportStatus.RESOLVED and report.reporter_id == request.user.id:
        return error_response(request, 403, "self_resolution_blocked",
                              "You cannot resolve a report you submitted yourself.")
    evidence = None
    photo = request.FILES.get("photo")
    if photo is not None:
        try:
            fields = process_and_store(photo)
        except MediaValidationError as exc:
            return error_response(request, 400, "invalid_media", str(exc))
        evidence = ReportMedia.objects.create(report=report, uploaded_by=request.user, **fields)
    elif request.data.get("evidenceMediaId"):
        evidence = report.media.filter(id=request.data["evidenceMediaId"]).first()
        if evidence is None:
            return error_response(request, 400, "invalid_evidence",
                                  "Evidence does not belong to this report.")
    org_name = report.assigned_organization.name if report.assigned_organization_id else "agency"
    try:
        transition_report(
            report, to_status=to_status, actor=request.user,
            actor_label=f"Agency officer ({org_name})", source_type="verified_agency",
            reason=_reason(request),
            public_note=str(request.data.get("publicNote", ""))[:2000],
            private_note=str(request.data.get("privateNote", ""))[:2000],
            evidence_media=evidence)
    except TransitionError as exc:
        return error_response(request, 409, "invalid_transition", str(exc))
    audit(request.user, "agency.transition", "report", report.public_id,
          {"to": to_status, "reason": _reason(request),
           "evidenceMediaId": str(evidence.id) if evidence else None})
    notify_reporter(report, "status_change", "Your report status changed",
                    f"Report {report.public_id} is now {to_status}.")
    report.refresh_from_db()
    return Response(staff_projection(report))


def _follow_up_payload(f):
    return {"id": f.id, "reportPublicId": f.report.public_id, "reason": f.reason,
            "status": f.status, "createdAt": f.created_at.isoformat(),
            "handledAt": f.handled_at.isoformat() if f.handled_at else None}


@api_view(["GET"])
def agency_follow_ups(request):
    gate = staff_gate(request)
    if gate:
        return gate
    if not _agency_assignments(request.user):
        return error_response(request, 403, "agency_required", "Agency officer role required.")
    org_ids = [a.organization_id for a in _agency_assignments(request.user) if a.organization_id]
    rows = (FollowUpRequest.objects.select_related("report")
            .filter(Q(report__assigned_to=request.user)
                    | Q(report__assigned_organization_id__in=org_ids))[:200])
    return Response({"results": [_follow_up_payload(f) for f in rows]})


@api_view(["GET"])
def staff_follow_ups(request):
    gate = staff_gate(request)
    if gate:
        return gate
    scoped_ids = scoped_reports_queryset(
        request.user, Report.objects.filter(is_demo=False)).values_list("id", flat=True)
    rows = (FollowUpRequest.objects.select_related("report")
            .filter(report_id__in=list(scoped_ids)[:500]))
    if request.query_params.get("status"):
        rows = rows.filter(status=request.query_params["status"])
    rows = rows[:200]
    return Response({"results": [_follow_up_payload(f) for f in rows]})


@api_view(["POST"])
def follow_up_handle(request, follow_up_id):
    gate = staff_gate(request)
    if gate:
        return gate
    follow_up = get_object_or_404(FollowUpRequest.objects.select_related("report"),
                                  id=follow_up_id)
    report = follow_up.report
    if not (staff_can_access(request.user, report, roles=MODERATOR_ROLES)
            or _agency_can_access(request.user, report)):
        return error_response(request, 404, "not_found", "Follow-up not found in your scope.")
    follow_up.status = "handled"
    follow_up.handled_by = request.user
    follow_up.handled_at = timezone.now()
    follow_up.save(update_fields=["status", "handled_by", "handled_at"])
    audit(request.user, "follow_up.handled", "report", report.public_id,
          {"followUpId": follow_up.id})
    return Response(_follow_up_payload(follow_up))


# --- Slice 5: follow-up flag + notifications ------------------------------------

@api_view(["POST"])
@throttle_classes([FollowUpThrottle])
def request_follow_up(request, public_id):
    report = Report.objects.filter(public_id=public_id).first()
    if report is None:
        return error_response(request, 404, "not_found", "Report not found.")
    user = _authed(request)
    is_owner = user is not None and report.reporter_id == user.id
    has_secret = verify_tracking_secret(
        report, request.data.get("trackingSecret") or request.headers.get("X-Tracking-Secret"))
    if report.visibility != Visibility.APPROVED and not (is_owner or has_secret):
        return error_response(request, 403, "forbidden",
                              "Follow-up for an unpublished report needs the owner "
                              "account or tracking secret.")
    identity = _identity_hash(request)
    since = timezone.now() - timedelta(hours=24)
    if FollowUpRequest.objects.filter(report=report, identity_hash=identity,
                                      created_at__gte=since).exists():
        return error_response(request, 429, "follow_up_rate_limited",
                              "One follow-up per report per day. Your earlier flag "
                              "is already with CivicAlert for review.")
    follow_up = FollowUpRequest.objects.create(
        report=report, requested_by=user, identity_hash=identity,
        reason=str(request.data.get("reason", ""))[:500])
    audit(user, "follow_up.requested", "report", report.public_id,
          {"followUpId": follow_up.id})
    notify_users(scoped_moderators(report) + assigned_officers(report), report,
                 "follow_up", "Follow-up requested",
                 f"A follow-up was requested on report {report.public_id}. "
                 "This is an internal CivicAlert review flag, not an official escalation.")
    return Response({"id": follow_up.id, "status": follow_up.status,
                     "message": "Flag received; CivicAlert will review. This does not "
                                "promise agency action or an official escalation."},
                    status=201)


def _notification_payload(n):
    return {"id": n.id, "kind": n.kind, "channel": n.channel, "title": n.title,
            "body": n.body, "deliveryState": n.delivery_state,
            "reportPublicId": n.report.public_id if n.report_id else None,
            "readAt": n.read_at.isoformat() if n.read_at else None,
            "createdAt": n.created_at.isoformat()}


@api_view(["GET"])
def my_notifications(request):
    user = _authed(request)
    if user is None:
        return error_response(request, 401, "authentication_required", "Sign in required.")
    qs = Notification.objects.filter(recipient=user, channel="in_app").select_related("report")
    unread = qs.filter(read_at__isnull=True).count()
    return Response({**_paginate(request, [_notification_payload(n) for n in qs[:500]]),
                     "unread": unread})


@api_view(["POST"])
def notification_read(request, notification_id):
    user = _authed(request)
    if user is None:
        return error_response(request, 401, "authentication_required", "Sign in required.")
    notification = get_object_or_404(Notification, id=notification_id, recipient=user)
    if notification.read_at is None:
        notification.read_at = timezone.now()
        notification.save(update_fields=["read_at"])
    return Response(_notification_payload(notification))


@api_view(["POST"])
def notifications_read_all(request):
    user = _authed(request)
    if user is None:
        return error_response(request, 401, "authentication_required", "Sign in required.")
    updated = Notification.objects.filter(
        recipient=user, channel="in_app", read_at__isnull=True).update(read_at=timezone.now())
    return Response({"markedRead": updated})


# --- Slice 6: flagging, duplicate hints, audit viewer ----------------------------

def _flag_payload(f):
    return {"id": f.id, "reportPublicId": f.report.public_id, "reason": f.reason,
            "details": f.details, "status": f.status,
            "reviewReason": f.review_reason, "createdAt": f.created_at.isoformat()}


@api_view(["POST"])
@throttle_classes([FlagThrottle])
def flag_report(request, public_id):
    gate = turnstile_gate(request)
    if gate:
        return gate
    report = Report.objects.filter(public_id=public_id, visibility=Visibility.APPROVED).first()
    if report is None:
        return error_response(request, 404, "not_found", "Report not found or not published.")
    reason = str(request.data.get("reason", "")).strip()
    if reason not in ("inaccurate", "abusive", "personal_data", "spam", "other"):
        return error_response(request, 400, "invalid_reason",
                              "reason must be inaccurate, abusive, personal_data, spam or other.")
    identity = _identity_hash(request)
    since = timezone.now() - timedelta(hours=24)
    if ModerationFlag.objects.filter(report=report, identity_hash=identity,
                                     created_at__gte=since).exists():
        return error_response(request, 429, "flag_rate_limited",
                              "You already flagged this report in the last 24 hours.")
    flag = ModerationFlag.objects.create(
        report=report, flagged_by=_authed(request), identity_hash=identity,
        reason=reason, details=str(request.data.get("details", ""))[:500])
    audit(_authed(request), "report.flagged", "report", report.public_id,
          {"flagId": flag.id, "reason": reason})
    notify_users(scoped_moderators(report), report, "moderation_flag",
                 "Public report flagged",
                 f"Report {report.public_id} was flagged ({reason}) for moderation review.")
    return Response({"id": flag.id, "status": flag.status,
                     "message": "Thanks. A moderator will review this report."}, status=201)


@api_view(["GET"])
def moderation_flags(request):
    gate = staff_gate(request)
    if gate:
        return gate
    if not any(a.role in MODERATOR_ROLES for a in active_assignments(request.user)):
        return error_response(request, 403, "moderator_required",
                              "Moderator or admin role required.")
    scoped_ids = scoped_reports_queryset(
        request.user, Report.objects.filter(is_demo=False)).values_list("id", flat=True)
    rows = (ModerationFlag.objects.select_related("report")
            .filter(report_id__in=list(scoped_ids)[:500]))
    if request.query_params.get("status"):
        rows = rows.filter(status=request.query_params["status"])
    rows = rows[:200]
    return Response({"results": [_flag_payload(f) for f in rows]})


@api_view(["POST"])
def moderation_flag_review(request, flag_id):
    gate = staff_gate(request)
    if gate:
        return gate
    err = _require_reason(request)
    if err:
        return err
    flag = get_object_or_404(ModerationFlag.objects.select_related("report"), id=flag_id)
    if not staff_can_access(request.user, flag.report, roles=MODERATOR_ROLES):
        return error_response(request, 404, "not_found", "Flag not found in your scope.")
    outcome = request.data.get("outcome")
    if outcome not in ("dismissed", "actioned"):
        return error_response(request, 400, "invalid_outcome",
                              "outcome must be dismissed or actioned.")
    with transaction.atomic():
        flag.status = outcome
        flag.reviewed_by = request.user
        flag.review_reason = _reason(request)
        flag.reviewed_at = timezone.now()
        flag.save()
        if outcome == "actioned" and request.data.get("hideReport"):
            set_visibility(flag.report, visibility=Visibility.HIDDEN, actor=request.user,
                           actor_label="CivicAlert moderator",
                           source_type="civicalert_moderator", reason=_reason(request))
        audit(request.user, "moderation.flag_review", "report", flag.report.public_id,
              {"flagId": flag.id, "outcome": outcome, "reason": _reason(request)})
    return Response(_flag_payload(flag))


@api_view(["GET"])
def duplicate_hints(request, public_id):
    report, err = _moderator_report(request, public_id)
    if err:
        return err
    window_start = report.created_at - timedelta(days=30)
    window_end = report.created_at + timedelta(days=30)
    # Same category, same/adjacent 0.01-degree grid cell, +/-30 days. Hints
    # only: a moderator decides; nothing is auto-merged.
    candidates = (Report.objects.filter(
        category=report.category, is_demo=report.is_demo,
        created_at__gte=window_start, created_at__lte=window_end,
        public_lat__gte=report.public_lat - Decimal('0.01'), public_lat__lte=report.public_lat + Decimal('0.01'),
        public_lng__gte=report.public_lng - Decimal('0.01'), public_lng__lte=report.public_lng + Decimal('0.01'))
        .exclude(pk=report.pk).exclude(status=ReportStatus.DUPLICATE)
        .select_related("category").prefetch_related("media", "events")[:50])
    hints = [r for r in candidates
             if staff_can_access(request.user, r, roles=MODERATOR_ROLES)]
    return Response({"results": [staff_projection(r) for r in hints],
                     "method": "Same category, same or adjacent ~1.1km grid cell, "
                               "created within 30 days. Hints only; no automatic merge."})


@api_view(["GET"])
def audit_log_list(request):
    err = _admin_gate(request)
    if err:
        return err
    qs = AuditLog.objects.select_related("actor").all()
    if not is_nationwide_admin(request.user):
        qs = qs.filter(actor=request.user)  # scoped admins see their own actions
    if request.query_params.get("action"):
        qs = qs.filter(action=request.query_params["action"])
    if request.query_params.get("targetId"):
        qs = qs.filter(target_id=request.query_params["targetId"])
    rows = [{
        "id": str(row.id), "action": row.action, "targetType": row.target_type,
        "targetId": row.target_id, "details": row.details,
        "actorEmail": row.actor.email if row.actor_id else None,
        "createdAt": row.created_at.isoformat(),
    } for row in qs[:500]]
    return Response(_paginate(request, rows))


# --- Slice 7: NIPOST -------------------------------------------------------------

@api_view(["POST"])
@throttle_classes([PostcodeThrottle])
def postcode_lookup(request):
    postcode = str(request.data.get("postcode", "")).strip()[:32]
    if not postcode:
        return error_response(request, 400, "invalid_input", "A postcode is required.")
    try:
        result = nipost_adapter.lookup(postcode)
    except NipostUnavailable as exc:
        PostcodeLookup.objects.create(input_code=postcode, verification_status="unavailable")
        return Response({
            "code": "nipost_unavailable", "input": postcode,
            "verificationStatus": "unavailable", "provider": "nipost",
            "message": str(exc) + " Postcode support is planned; manual postcodes "
                                   "are stored unverified.",
        }, status=503)
    PostcodeLookup.objects.create(input_code=postcode,
                                  verification_status=result["verificationStatus"])
    return Response(result)


# --- Slice 8: pilot + contact intake ----------------------------------------------

def _honeypot_tripped(request):
    return bool(str(request.data.get("website", "")).strip()
                or str(request.data.get("companyWebsite", "")).strip())


@api_view(["POST"])
@throttle_classes([PilotContactThrottle])
def pilot_request_create(request):
    gate = turnstile_gate(request)
    if gate:
        return gate
    if _honeypot_tripped(request):
        return error_response(request, 400, "spam_rejected", "Submission rejected.")
    data = request.data
    org_name = str(data.get("organizationName", "")).strip()[:200]
    contact_name = str(data.get("contactName", "")).strip()[:120]
    contact_email = str(data.get("contactEmail", "")).strip().lower()[:254]
    if not org_name or not contact_name or "@" not in contact_email:
        return error_response(request, 400, "invalid_input",
                              "Organisation, contact name and a valid contact email are required.")
    row = PilotRequest.objects.create(
        organization_name=org_name, organization_type=str(data.get("organizationType", ""))[:80],
        contact_name=contact_name, contact_email=contact_email,
        contact_phone=str(data.get("contactPhone", ""))[:32],
        state=str(data.get("state", ""))[:80], lga=str(data.get("lga", ""))[:120],
        message=str(data.get("message", ""))[:4000])
    audit(_authed(request), "pilot_request.created", "pilot_request", row.id,
          {"organization": org_name})
    return Response({
        "id": row.id, "status": row.status,
        "message": "Pilot request received. This does not create an account, grant "
                   "agency access, or make your organisation a partner. CivicAlert "
                   "reviews and verifies every request manually.",
    }, status=201)


@api_view(["POST"])
@throttle_classes([PilotContactThrottle])
def contact_create(request):
    gate = turnstile_gate(request)
    if gate:
        return gate
    if _honeypot_tripped(request):
        return error_response(request, 400, "spam_rejected", "Submission rejected.")
    data = request.data
    name = str(data.get("name", "")).strip()[:120]
    email = str(data.get("email", "")).strip().lower()[:254]
    message = str(data.get("message", "")).strip()[:4000]
    if not name or "@" not in email or not message:
        return error_response(request, 400, "invalid_input",
                              "Name, a valid email and a message are required.")
    row = ContactMessage.objects.create(
        name=name, email=email, subject=str(data.get("subject", ""))[:200], message=message)
    audit(_authed(request), "contact.created", "contact_message", row.id)
    return Response({"id": row.id, "status": row.status,
                     "message": "Message received by CivicAlert."}, status=201)


def _pilot_payload(row):
    return {"id": row.id, "kind": "pilot", "organizationName": row.organization_name,
            "organizationType": row.organization_type, "contactName": row.contact_name,
            "contactEmail": row.contact_email, "contactPhone": row.contact_phone,
            "state": row.state, "lga": row.lga, "message": row.message,
            "status": row.status, "responseNote": row.response_note,
            "createdAt": row.created_at.isoformat()}


def _contact_payload(row):
    return {"id": row.id, "kind": "contact", "name": row.name, "email": row.email,
            "subject": row.subject, "message": row.message, "status": row.status,
            "responseNote": row.response_note, "createdAt": row.created_at.isoformat()}


@api_view(["GET"])
def admin_inbox(request):
    err = _admin_gate(request)
    if err:
        return err
    kind = request.query_params.get("kind")
    items = []
    if kind in (None, "pilot"):
        items += [_pilot_payload(r) for r in PilotRequest.objects.all()[:200]]
    if kind in (None, "contact"):
        items += [_contact_payload(r) for r in ContactMessage.objects.all()[:200]]
    items.sort(key=lambda item: item["createdAt"], reverse=True)
    if request.query_params.get("status"):
        items = [i for i in items if i["status"] == request.query_params["status"]]
    return Response(_paginate(request, items))


@api_view(["POST"])
def admin_inbox_update(request, kind, item_id):
    err = _admin_gate(request)
    if err:
        return err
    model = {"pilot": PilotRequest, "contact": ContactMessage}.get(kind)
    if model is None:
        return error_response(request, 404, "not_found", "Unknown inbox kind.")
    row = get_object_or_404(model, id=item_id)
    status_value = request.data.get("status")
    if status_value not in ("new", "read", "responded", "closed"):
        return error_response(request, 400, "invalid_status",
                              "status must be new, read, responded or closed.")
    row.status = status_value
    row.reviewed_by = request.user
    if "responseNote" in request.data:
        row.response_note = str(request.data.get("responseNote") or "")[:4000]
    row.save()
    # Deliberately no role/account provisioning path from the inbox.
    audit(request.user, "inbox.updated", kind, row.id, {"status": status_value})
    return Response(_pilot_payload(row) if kind == "pilot" else _contact_payload(row))


# --- Slice 9: analytics -------------------------------------------------------------

def _counts(qs, field):
    return {row[field]: row["n"] for row in qs.values(field).annotate(n=Count("id"))}


@api_view(["GET"])
def public_stats(request):
    qs = Report.objects.filter(visibility=Visibility.APPROVED, is_demo=False)
    return Response({
        "totalApproved": qs.count(),
        "byCategory": {row["category__slug"]: row["n"] for row in
                       qs.values("category__slug").annotate(n=Count("id"))},
        "byState": _counts(qs, "state"),
        "byStatus": _counts(qs, "status"),
        "method": "Counts of approved, published, non-demo reports only, "
                  "computed from the CivicAlert database at request time.",
        "generatedAt": timezone.now().isoformat(),
    })


@api_view(["GET"])
def admin_analytics(request):
    err = _admin_gate(request)
    if err:
        return err
    qs = scoped_reports_queryset(request.user, Report.objects.filter(is_demo=False))
    moderation_hours = [
        (r.moderated_at - r.created_at).total_seconds() / 3600
        for r in qs.filter(moderated_at__isnull=False)[:1000]]
    report_ids = list(qs.values_list("id", flat=True)[:2000])
    return Response({
        "totalReports": qs.count(),
        "byCategory": {row["category__slug"]: row["n"] for row in
                       qs.values("category__slug").annotate(n=Count("id"))},
        "byState": _counts(qs, "state"),
        "byStatus": _counts(qs, "status"),
        "byVisibility": _counts(qs, "visibility"),
        "medianModerationHours": (round(statistics.median(moderation_hours), 2)
                                  if moderation_hours else None),
        "moderatedCount": len(moderation_hours),
        "followUps": {"total": FollowUpRequest.objects.filter(report_id__in=report_ids).count(),
                      "open": FollowUpRequest.objects.filter(
                          report_id__in=report_ids, status="open").count()},
        "openFlags": ModerationFlag.objects.filter(
            report_id__in=report_ids, status="open").count(),
        "assignedReports": qs.filter(assigned_organization__isnull=False).count(),
        "demoExcluded": True,
        "method": "Real database counts inside your admin scope; demo reports excluded. "
                  "Median moderation time is submission to first publish/reject/merge decision.",
        "generatedAt": timezone.now().isoformat(),
    })
