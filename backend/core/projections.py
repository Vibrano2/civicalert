"""Authorized data projections (schema doc section 5).

public_projection is the ONLY shape anonymous/public callers ever receive:
grid-snapped coordinates, approved media via signed URLs, public events.
It must never include precise GPS, address, contact, hidden name, reporter
identity, tracking-secret hash or private notes. Tests pin this.
"""
from decimal import ROUND_HALF_UP, Decimal

from .security import sign_media_token


def _event_public(event):
    return {
        "eventType": event.event_type,
        "fromStatus": event.from_status or None,
        "toStatus": event.to_status or None,
        "actorLabel": event.actor_label,
        "sourceType": event.source_type,
        "publicNote": event.public_note,
        "occurredAt": event.occurred_at.isoformat(),
    }


def _public_location(report):
    if report.location_precision == "hidden":
        return None
    if report.location_precision == "coarse":
        snap = lambda v: float(Decimal(str(v)).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))
        return {"lat": snap(report.public_lat), "lng": snap(report.public_lng)}
    return {"lat": float(report.public_lat), "lng": float(report.public_lng)}


def public_projection(report, request=None):
    media = []
    for item in report.media.all():
        if item.moderation_status == "approved":
            media.append({
                "id": str(item.id),
                "contentType": item.content_type,
                "downloadUrl": f"/api/v1/media/{item.id}/download/?token={sign_media_token(item.id)}",
            })
    return {
        "publicId": report.public_id,
        "category": {"slug": report.category.slug, "label": report.category.label},
        # Moderator-redacted public text wins over the original when set.
        "title": report.public_title or report.title,
        "description": report.public_description or report.description,
        "status": report.status,
        "state": report.state,
        "lga": report.lga,
        # Grid-snapped only; precise_lat/lng are never read here. Moderators
        # may coarsen further (0.1 degree) or hide the pin entirely.
        "publicLocation": _public_location(report),
        "locationPrecision": report.location_precision,
        "postcodeStatus": report.postcode_status,
        "reporterName": None if report.hide_public_name else (report.reporter_name_private or None),
        "isDemo": report.is_demo,
        "media": media,
        "events": [_event_public(e) for e in report.events.all() if e.visibility == "public"],
        "createdAt": report.created_at.isoformat(),
        "publishedAt": report.published_at.isoformat() if report.published_at else None,
    }


def reporter_projection(report):
    """Owner / tracking-secret view: own precise location, no contact echo."""
    data = public_projection(report)
    data.update({
        "visibility": report.visibility,
        "preciseLocation": {"lat": float(report.precise_lat), "lng": float(report.precise_lng)},
        "address": report.address_private,
        "hidePublicName": report.hide_public_name,
        "media": [{"id": str(m.id), "contentType": m.content_type,
                   "moderationStatus": m.moderation_status} for m in report.media.all()],
        "events": [_event_public(e) for e in report.events.all()],
    })
    return data


def staff_projection(report):
    """Scoped staff view: precise location + contact (access is audit-logged
    by the caller), private notes included."""
    data = reporter_projection(report)
    data.update({
        "reporterContact": report.reporter_contact_private,
        "originalTitle": report.title,
        "originalDescription": report.description,
        "publicTitle": report.public_title,
        "publicDescription": report.public_description,
        "canonicalPublicId": report.canonical_report.public_id if report.canonical_report_id else None,
        "assignedOrganization": ({"id": report.assigned_organization_id,
                                  "name": report.assigned_organization.name}
                                 if report.assigned_organization_id else None),
        "assignedToId": report.assigned_to_id,
        "openFlags": report.flags.filter(status="open").count() if hasattr(report, "flags") else 0,
        "openFollowUps": report.follow_ups.filter(status="open").count() if hasattr(report, "follow_ups") else 0,
        "reporterNamePrivate": report.reporter_name_private,
        "postcodeRaw": report.postcode_raw,
        "events": [{
            **_event_public(e),
            "privateNote": e.private_note,
            "reason": e.reason,
            "visibility": e.visibility,
            "actorId": e.actor_id,
        } for e in report.events.all()],
    })
    return data
