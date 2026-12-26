"""Report, media, staff and role-admin endpoints (slices 1-2).

Publication gate: reports are created pending_review/unpublished; only a
scoped moderator/admin can approve visibility, and public endpoints only
ever return approved reports through the public projection.
"""
from pathlib import Path

from django.conf import settings
from django.contrib.auth import get_user_model
from django.http import FileResponse, JsonResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from .errors import error_response
from .launch import turnstile_gate
from .media import MediaValidationError, process_and_store
from .models import (Category, Report, ReportMedia, Role, RoleAssignment,
                     Visibility)
from .projections import public_projection, reporter_projection, staff_projection
from .scope import (assignment_within_granter_scope, is_nationwide_admin,
                    is_staff, scoped_reports_queryset, staff_can_access)
from .security import verify_media_token, verify_tracking_secret
from .services import TransitionError, audit, create_report, set_visibility, transition_report

User = get_user_model()


class ReportCreateThrottle(ScopedRateThrottle):
    scope = "report_create"


class TrackThrottle(ScopedRateThrottle):
    scope = "track"


def health(request):
    from django.db import connection

    try:
        connection.ensure_connection()
        db = "ok"
    except Exception:
        db = "unavailable"
    return JsonResponse({"status": "ok" if db == "ok" else "degraded",
                         "database": db, "emailConfigured": settings.EMAIL_CONFIGURED})


def _authed(request):
    return request.user if getattr(request, "user", None) is not None else None


def staff_gate(request):
    """Returns an error Response, or None if the caller may use staff APIs."""
    user = _authed(request)
    if user is None:
        return error_response(request, 401, "authentication_required", "Sign in required.")
    if not is_staff(user):
        return error_response(request, 403, "staff_required", "Staff role required.")
    if settings.REQUIRE_STAFF_2FA:
        token = getattr(request, "auth_token", None)
        if token is None or not token.totp_verified:
            return error_response(request, 403, "totp_required",
                                  "Staff access requires confirmed two-factor authentication.")
    return None


def _paginate(request, items):
    try:
        page = max(1, int(request.query_params.get("page", 1)))
        page_size = min(50, max(1, int(request.query_params.get("pageSize", 20))))
    except ValueError:
        page, page_size = 1, 20
    total = len(items)
    start = (page - 1) * page_size
    return {"results": items[start:start + page_size], "page": page,
            "pageSize": page_size, "total": total}


@api_view(["GET"])
def categories(request):
    rows = Category.objects.filter(active=True, phase=1)
    return Response({"results": [{"slug": c.slug, "label": c.label, "phase": c.phase} for c in rows]})


@api_view(["POST"])
@throttle_classes([ReportCreateThrottle])
def create_report_view(request):
    gate = turnstile_gate(request)
    if gate:
        return gate
    data = request.data
    # Spam controls: honeypot fields real users never fill, length/link caps.
    if str(data.get("website", "")).strip() or str(data.get("companyWebsite", "")).strip():
        return error_response(request, 400, "spam_rejected", "Submission rejected.")
    if len(str(data.get("description", ""))) > 4000 or len(str(data.get("title", ""))) > 200:
        return error_response(request, 400, "invalid_input",
                              "Title (200) or description (4000) is too long.")
    if str(data.get("description", "")).lower().count("http") > 3:
        return error_response(request, 400, "spam_rejected",
                              "Too many links in the description.")
    category = Category.objects.filter(slug=data.get("category"), active=True).first()
    if category is None:
        return error_response(request, 400, "invalid_category", "Choose a valid report category.")
    description = str(data.get("description", "")).strip()
    state = str(data.get("state", "")).strip()
    try:
        lat, lng = float(data.get("lat")), float(data.get("lng"))
    except (TypeError, ValueError):
        return error_response(request, 400, "invalid_location", "A valid location pin is required.")
    if not description or not state or not (-90 <= lat <= 90 and -180 <= lng <= 180):
        return error_response(request, 400, "invalid_input",
                              "Description, state and a valid location are required.")
    idempotency_key = request.headers.get("Idempotency-Key") or None
    if idempotency_key:
        existing = Report.objects.filter(idempotency_key=idempotency_key).first()
        if existing is not None:
            # Retry-safe: never re-issue the tracking secret.
            return Response({"publicId": existing.public_id, "status": existing.status,
                             "visibility": existing.visibility, "duplicate": True}, status=200)
    user = _authed(request)
    report, secret = create_report(
        category=category, description=description, lat=lat, lng=lng, state=state,
        reporter=user,
        title=str(data.get("title", ""))[:200],
        lga=str(data.get("lga", ""))[:120],
        address_private=str(data.get("address", ""))[:300],
        location_source=str(data.get("locationSource", "manual_pin"))[:32],
        postcode_raw=str(data.get("postcode", ""))[:32],
        postcode_status="not_checked",  # NIPOST gated; never claim verified
        hide_public_name=str(data.get("hidePublicName", "true")).lower() not in ("false", "0", "no"),
        reporter_name_private=str(data.get("reporterName", ""))[:120],
        reporter_contact_private=str(data.get("reporterContact", ""))[:200],
        consent_version=str(data.get("consentVersion", ""))[:32],
        idempotency_key=idempotency_key,
    )
    photos = request.FILES.getlist("photos")[:settings.MAX_PHOTOS_PER_REPORT]
    media_errors = []
    for photo in photos:
        try:
            fields = process_and_store(photo)
            ReportMedia.objects.create(report=report, uploaded_by=user, **fields)
        except MediaValidationError as exc:
            media_errors.append(str(exc))
    return Response({
        "publicId": report.public_id,
        "trackingSecret": secret,  # shown once; only its SHA-256 hash is stored
        "status": report.status,
        "visibility": report.visibility,
        "isDemo": False,
        "mediaErrors": media_errors,
        "message": "Report received by CivicAlert and awaiting moderation review. "
                   "It is not public yet and has not been sent to any agency.",
    }, status=201)


@api_view(["GET"])
def public_report_list(request):
    qs = (Report.objects.filter(visibility=Visibility.APPROVED)
          .select_related("category").prefetch_related("media", "events"))
    if request.query_params.get("includeDemo") != "1":
        qs = qs.filter(is_demo=False)  # demo segregated from real counts/lists
    if request.query_params.get("category"):
        qs = qs.filter(category__slug=request.query_params["category"])
    if request.query_params.get("state"):
        qs = qs.filter(state__iexact=request.query_params["state"])
    items = [public_projection(r) for r in qs[:500]]
    return Response(_paginate(request, items))


@api_view(["GET"])
def public_report_detail(request, public_id):
    report = (Report.objects.filter(public_id=public_id, visibility=Visibility.APPROVED)
              .select_related("category").prefetch_related("media", "events").first())
    if report is None:
        return error_response(request, 404, "not_found", "Report not found or not published.")
    return Response(public_projection(report))


@api_view(["POST"])
@throttle_classes([TrackThrottle])
def track_report(request, public_id):
    report = (Report.objects.filter(public_id=public_id)
              .select_related("category").prefetch_related("media", "events").first())
    if report is None or not verify_tracking_secret(report, request.data.get("trackingSecret")):
        return error_response(request, 403, "invalid_tracking_secret",
                              "Tracking reference or secret is incorrect.")
    return Response(reporter_projection(report))


@api_view(["GET"])
def my_reports(request):
    user = _authed(request)
    if user is None:
        return error_response(request, 401, "authentication_required", "Sign in required.")
    qs = (Report.objects.filter(reporter=user, is_demo=False)
          .select_related("category").prefetch_related("media", "events"))
    return Response(_paginate(request, [reporter_projection(r) for r in qs[:500]]))


def _can_access_media(request, media):
    if verify_media_token(media.id, request.query_params.get("token")):
        # Signed URLs are minted only for approved media on approved reports,
        # or for an authorized caller; re-check the public case here.
        if media.moderation_status == "approved" and media.report.visibility == Visibility.APPROVED:
            return True
        user = _authed(request)
        return user is not None and (media.report.reporter_id == user.id
                                     or staff_can_access(user, media.report))
    user = _authed(request)
    if user is not None and (media.report.reporter_id == user.id
                             or staff_can_access(user, media.report)):
        return True
    return verify_tracking_secret(media.report, request.headers.get("X-Tracking-Secret"))


@api_view(["GET"])
def media_download(request, media_id):
    media = get_object_or_404(ReportMedia.objects.select_related("report"), id=media_id)
    if not _can_access_media(request, media):
        return error_response(request, 403, "forbidden", "This evidence file is private.")
    path = Path(settings.PRIVATE_MEDIA_ROOT) / media.private_path
    if not path.exists():
        return error_response(request, 404, "not_found", "Evidence file not found.")
    audit(_authed(request), "media.download", "media", media.id)
    return FileResponse(path.open("rb"), content_type=media.content_type)


@api_view(["POST"])
def upload_media(request, public_id):
    report = get_object_or_404(Report, public_id=public_id)
    user = _authed(request)
    allowed = (user is not None and (report.reporter_id == user.id or staff_can_access(user, report))) \
        or verify_tracking_secret(report, request.headers.get("X-Tracking-Secret"))
    if not allowed:
        return error_response(request, 403, "forbidden", "You cannot add evidence to this report.")
    if report.media.count() >= settings.MAX_PHOTOS_PER_REPORT:
        return error_response(request, 400, "media_limit", "Photo limit reached for this report.")
    photo = request.FILES.get("photo")
    if photo is None:
        return error_response(request, 400, "invalid_input", "Attach a photo file.")
    try:
        fields = process_and_store(photo)
    except MediaValidationError as exc:
        return error_response(request, 400, "invalid_media", str(exc))
    media = ReportMedia.objects.create(report=report, uploaded_by=user, **fields)
    audit(user, "media.upload", "report", report.public_id, {"media": str(media.id)})
    return Response({"id": str(media.id), "moderationStatus": media.moderation_status}, status=201)


# --- Staff (moderator / agency officer / admin), scope-checked ---------------

@api_view(["GET"])
def staff_report_list(request):
    gate = staff_gate(request)
    if gate:
        return gate
    qs = (scoped_reports_queryset(request.user, Report.objects.filter(is_demo=False))
          .select_related("category").prefetch_related("media", "events"))
    from .scope import active_assignments as _assignments
    roles = {a.role for a in _assignments(request.user)}
    if Role.AGENCY_OFFICER in roles and not roles & {Role.MODERATOR, Role.ADMIN}:
        from django.db.models import Q as _Q
        org_ids = [a.organization_id for a in _assignments(request.user)
                   if a.role == Role.AGENCY_OFFICER and a.organization_id]
        qs = qs.filter(_Q(assigned_to=request.user)
                       | _Q(assigned_organization_id__in=org_ids))
    if request.query_params.get("visibility"):
        qs = qs.filter(visibility=request.query_params["visibility"])
    if request.query_params.get("status"):
        qs = qs.filter(status=request.query_params["status"])
    return Response(_paginate(request, [staff_projection(r) for r in qs[:500]]))


@api_view(["GET"])
def staff_report_detail(request, public_id):
    gate = staff_gate(request)
    if gate:
        return gate
    report = get_object_or_404(Report.objects.select_related("category")
                               .prefetch_related("media", "events"), public_id=public_id)
    if not staff_can_access(request.user, report):
        return error_response(request, 404, "not_found", "Report not found in your scope.")
    from .scope import active_assignments as _assignments
    roles = {a.role for a in _assignments(request.user)}
    if Role.AGENCY_OFFICER in roles and not roles & {Role.MODERATOR, Role.ADMIN}:
        from .workflow_views import _agency_can_access
        if not _agency_can_access(request.user, report):
            return error_response(request, 404, "not_found",
                                  "Report is not assigned to you or your organisation.")
    audit(request.user, "report.staff_view", "report", report.public_id)
    return Response(staff_projection(report))


@api_view(["POST"])
def staff_transition(request, public_id):
    gate = staff_gate(request)
    if gate:
        return gate
    report = get_object_or_404(Report, public_id=public_id)
    if not staff_can_access(request.user, report):
        return error_response(request, 404, "not_found", "Report not found in your scope.")
    to_status = request.data.get("toStatus")
    visibility = request.data.get("visibility")
    is_moderator = staff_can_access(request.user, report, roles=(Role.MODERATOR, Role.ADMIN))
    if visibility is not None and not is_moderator:
        return error_response(request, 403, "moderator_required",
                              "Only moderators/admins can publish or unpublish reports.")
    if visibility is not None and visibility not in Visibility.values:
        return error_response(request, 400, "invalid_visibility", "Unknown visibility value.")
    evidence = None
    if request.data.get("evidenceMediaId"):
        evidence = report.media.filter(id=request.data["evidenceMediaId"]).first()
        if evidence is None:
            return error_response(request, 400, "invalid_evidence", "Evidence does not belong to this report.")
    if visibility == Visibility.APPROVED and report.media.filter(
            moderation_status="pending").exists():
        # Explicit media moderation: publishing never auto-approves media.
        return error_response(request, 409, "pending_media_moderation",
                              "Pending photos must be approved or rejected by a "
                              "moderator before publishing.")
    if not is_moderator and to_status == "resolved" and report.reporter_id == request.user.id:
        return error_response(request, 403, "self_resolution_blocked",
                              "You cannot resolve a report you submitted yourself.")
    source_type = "civicalert_moderator" if is_moderator else "verified_agency"
    actor_label = ("CivicAlert moderator" if is_moderator else "Verified agency officer")
    try:
        if to_status:
            transition_report(
                report, to_status=to_status, actor=request.user, actor_label=actor_label,
                source_type=source_type, reason=str(request.data.get("reason", ""))[:300],
                public_note=str(request.data.get("publicNote", "")),
                private_note=str(request.data.get("privateNote", "")),
                visibility=visibility, evidence_media=evidence)
        elif visibility is not None:
            set_visibility(report, visibility=visibility, actor=request.user,
                           actor_label=actor_label, source_type=source_type,
                           reason=str(request.data.get("reason", ""))[:300])
        else:
            return error_response(request, 400, "invalid_input", "Provide toStatus and/or visibility.")
    except TransitionError as exc:
        return error_response(request, 409, "invalid_transition", str(exc))
    report.refresh_from_db()
    from .notifications import notify_reporter
    if visibility is not None:
        notify_reporter(report, "moderation_decision", "Moderation update on your report",
                        f"Report {report.public_id} visibility is now {report.visibility}.")
    elif to_status:
        notify_reporter(report, "status_change", "Your report status changed",
                        f"Report {report.public_id} is now {report.status}.")
    return Response(staff_projection(report))


# --- Role administration (multi-admin, scoped) --------------------------------

@api_view(["GET", "POST"])
def role_assignments(request):
    gate = staff_gate(request)
    if gate:
        return gate
    if not any(a.role == Role.ADMIN for a in request.user.role_assignments.filter(is_active=True)):
        return error_response(request, 403, "admin_required", "Admin role required.")
    if request.method == "GET":
        rows = RoleAssignment.objects.select_related("user").prefetch_related("categories")
        if not is_nationwide_admin(request.user):
            rows = rows.filter(granted_by=request.user)
        return Response({"results": [{
            "id": a.id, "userEmail": a.user.email, "role": a.role,
            "scopeState": a.scope_state, "scopeLga": a.scope_lga,
            "categories": list(a.categories.values_list("slug", flat=True)),
            "isActive": a.is_active,
        } for a in rows[:200]]})

    target = User.objects.filter(email=str(request.data.get("email", "")).strip().lower()).first()
    if target is None:
        return error_response(request, 404, "user_not_found", "No account with that email.")
    if target.id == request.user.id:
        return error_response(request, 403, "self_escalation_blocked",
                              "You cannot change your own roles.")
    role = request.data.get("role")
    if role not in Role.values:
        return error_response(request, 400, "invalid_role", "Unknown role.")
    scope_state = str(request.data.get("scopeState", ""))[:80]
    scope_lga = str(request.data.get("scopeLga", ""))[:120]
    cat_slugs = request.data.get("categories") or []
    categories = list(Category.objects.filter(slug__in=cat_slugs))
    if len(categories) != len(cat_slugs):
        return error_response(request, 400, "invalid_category", "Unknown category in scope.")
    if not assignment_within_granter_scope(request.user, role, scope_state, scope_lga,
                                           [c.id for c in categories]):
        return error_response(request, 403, "outside_your_scope",
                              "You can only grant roles inside your own scope; "
                              "only a nationwide admin can grant admin.")
    assignment = RoleAssignment.objects.create(
        user=target, role=role, scope_state=scope_state, scope_lga=scope_lga,
        granted_by=request.user)
    assignment.categories.set(categories)
    audit(request.user, "role.granted", "user", target.id,
          {"role": role, "scopeState": scope_state, "scopeLga": scope_lga,
           "categories": cat_slugs})
    return Response({"id": assignment.id, "userEmail": target.email, "role": role,
                     "scopeState": scope_state, "scopeLga": scope_lga,
                     "categories": cat_slugs}, status=201)


@api_view(["DELETE"])
def role_assignment_revoke(request, assignment_id):
    gate = staff_gate(request)
    if gate:
        return gate
    assignment = get_object_or_404(RoleAssignment, id=assignment_id)
    if assignment.user_id == request.user.id:
        return error_response(request, 403, "self_escalation_blocked",
                              "You cannot change your own roles.")
    if not is_nationwide_admin(request.user) and assignment.granted_by_id != request.user.id:
        return error_response(request, 403, "outside_your_scope",
                              "You can only revoke role grants you made.")
    assignment.is_active = False
    assignment.revoked_at = timezone.now()
    assignment.save(update_fields=["is_active", "revoked_at"])
    audit(request.user, "role.revoked", "user", assignment.user_id, {"role": assignment.role})
    return Response({"message": "Role assignment revoked."})
