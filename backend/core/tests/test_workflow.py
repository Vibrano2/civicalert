"""Slices 3-9 tests: moderation, agency, notifications, abuse, NIPOST,
pilot/contact, analytics. Authz isolation and fail-closed seams pinned."""
import io
import json
import tempfile

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image

from core.models import (AuditLog, Category, ContactMessage, FollowUpRequest,
                         ModerationFlag, Notification, Organization,
                         PHASE1_CATEGORIES, PilotRequest, Report, Role,
                         RoleAssignment, StatusEvent, Visibility)
from core.tests.test_api import auth, make_user

User = get_user_model()
MEDIA_TMP = tempfile.mkdtemp(prefix="civicalert-workflow-media-")


def jpeg():
    buf = io.BytesIO()
    Image.new("RGB", (32, 32), (10, 100, 50)).save(buf, format="JPEG")
    return buf.getvalue()


@override_settings(PRIVATE_MEDIA_ROOT=MEDIA_TMP, REQUIRE_STAFF_2FA=False,
                   EMAIL_CONFIGURED=False, WHATSAPP_CONFIGURED=False,
                   SMS_CONFIGURED=False, NIPOST_CONFIGURED=False)
class WorkflowBase(TestCase):
    def setUp(self):
        cache.clear()
        for slug, label in PHASE1_CATEGORIES:
            Category.objects.create(slug=slug, label=label)
        self.mod = make_user("mod@example.ng", role=Role.MODERATOR, scope_state="Lagos")
        self.kano_mod = make_user("kano-mod@example.ng", role=Role.MODERATOR, scope_state="Kano")
        self.admin = make_user("admin@example.ng", role=Role.ADMIN)
        self.org = Organization.objects.create(name="Lagos Waste Unit", jurisdiction_state="Lagos")
        self.officer = make_user("officer@example.ng", role=Role.AGENCY_OFFICER, scope_state="Lagos")
        RoleAssignment.objects.filter(user=self.officer, role=Role.AGENCY_OFFICER).update(
            organization=self.org)
        self.reporter = make_user("citizen@example.ng")

    def create(self, user=None, photo=False, **overrides):
        payload = {"category": "blocked-drainage", "description": "Drain blocked.",
                   "lat": 6.5244, "lng": 3.3792, "state": "Lagos", "lga": "Lagos Mainland",
                   "reporterContact": "citizen@example.ng", "postcode": "100001"}
        payload.update(overrides)
        headers = auth(user) if user else {}
        if photo:
            payload = {**payload, "lat": str(payload["lat"]), "lng": str(payload["lng"]),
                       "photos": SimpleUploadedFile("e.jpg", jpeg(), content_type="image/jpeg")}
            resp = self.client.post("/api/v1/reports/", data=payload, **headers)
        else:
            resp = self.client.post("/api/v1/reports/", data=json.dumps(payload),
                                    content_type="application/json", **headers)
        assert resp.status_code == 201, resp.content
        return resp.json()

    def post(self, url, payload, user=None):
        headers = auth(user) if user else {}
        return self.client.post(url, data=json.dumps(payload),
                                content_type="application/json", **headers)

    def publish(self, public_id):
        resp = self.post(f"/api/v1/staff/moderation/reports/{public_id}/approve/",
                         {"reason": "reviewed"}, self.mod)
        assert resp.status_code == 200, resp.content
        return resp


class ModerationTests(WorkflowBase):
    def test_queue_scoped_and_agency_excluded(self):
        lagos = self.create()
        self.create(state="Kano", lat=12.0, lng=8.5)
        queue = self.client.get("/api/v1/staff/moderation/queue/", **auth(self.mod)).json()
        self.assertEqual([r["publicId"] for r in queue["results"]], [lagos["publicId"]])
        denied = self.client.get("/api/v1/staff/moderation/queue/", **auth(self.officer))
        self.assertEqual(denied.status_code, 403)
        detail = self.client.get(
            f"/api/v1/staff/moderation/reports/{lagos['publicId']}/", **auth(self.kano_mod))
        self.assertEqual(detail.status_code, 404)
        ok = self.client.get(
            f"/api/v1/staff/moderation/reports/{lagos['publicId']}/", **auth(self.mod)).json()
        self.assertEqual(ok["reporterContact"], "citizen@example.ng")  # private, staff only

    def test_reason_required_and_redaction_applies_to_public(self):
        body = self.create(title="Call me on 0803", description="My house at 12 Secret St")
        no_reason = self.post(f"/api/v1/staff/moderation/reports/{body['publicId']}/approve/",
                              {}, self.mod)
        self.assertEqual(no_reason.status_code, 400)
        redact = self.post(f"/api/v1/staff/moderation/reports/{body['publicId']}/redact/",
                           {"title": "Blocked drain", "description": "Drain blocked in the area.",
                            "locationPrecision": "hidden", "hidePublicName": True,
                            "reason": "personal data removed"}, self.mod)
        self.assertEqual(redact.status_code, 200)
        self.publish(body["publicId"])
        public = self.client.get(f"/api/v1/public/reports/{body['publicId']}/").json()
        self.assertEqual(public["title"], "Blocked drain")
        self.assertNotIn("Secret St", json.dumps(public))
        self.assertIsNone(public["publicLocation"])
        self.assertTrue(AuditLog.objects.filter(action="moderation.redact").exists())
        self.assertTrue(StatusEvent.objects.filter(event_type="redaction").exists())

    def test_publish_gate_pending_media_and_explicit_reject(self):
        body = self.create(photo=True)
        blocked = self.post(f"/api/v1/staff/moderation/reports/{body['publicId']}/approve/",
                            {"reason": "ok"}, self.mod)
        self.assertEqual(blocked.status_code, 409)
        media = Report.objects.get(public_id=body["publicId"]).media.get()
        rejected = self.post(
            f"/api/v1/staff/moderation/reports/{body['publicId']}/media/{media.id}/",
            {"decision": "rejected", "reason": "shows a face"}, self.mod)
        self.assertEqual(rejected.status_code, 200)
        self.publish(body["publicId"])
        public = self.client.get(f"/api/v1/public/reports/{body['publicId']}/").json()
        self.assertEqual(public["media"], [])  # rejected media never public

    def test_reject_merge_assign_and_duplicate_hints(self):
        canonical = self.create()
        dupe = self.create(description="Same drain again")
        hints = self.client.get(
            f"/api/v1/staff/moderation/reports/{dupe['publicId']}/duplicate-hints/",
            **auth(self.mod)).json()
        self.assertIn(canonical["publicId"], [r["publicId"] for r in hints["results"]])
        merged = self.post(f"/api/v1/staff/moderation/reports/{dupe['publicId']}/merge/",
                           {"canonicalPublicId": canonical["publicId"], "reason": "same drain"},
                           self.mod)
        self.assertEqual(merged.status_code, 200)
        report = Report.objects.get(public_id=dupe["publicId"])
        self.assertEqual(report.status, "duplicate")
        self.assertEqual(report.canonical_report.public_id, canonical["publicId"])
        self.assertEqual(report.visibility, Visibility.HIDDEN)

        assigned = self.post(
            f"/api/v1/staff/moderation/reports/{canonical['publicId']}/assign/",
            {"organizationId": self.org.id, "reason": "waste unit remit"}, self.mod)
        self.assertEqual(assigned.status_code, 201)
        self.assertIn("not verified agency delivery", assigned.json()["handoffNote"])

        other = self.create(description="Spam report")
        rejected = self.post(f"/api/v1/staff/moderation/reports/{other['publicId']}/reject/",
                             {"reason": "not an environmental hazard"}, self.mod)
        self.assertEqual(rejected.status_code, 200)
        self.assertEqual(Report.objects.get(public_id=other["publicId"]).status, "rejected")


class AgencyTests(WorkflowBase):
    def assign(self, public_id):
        resp = self.post(f"/api/v1/staff/moderation/reports/{public_id}/assign/",
                         {"organizationId": self.org.id, "reason": "remit"}, self.mod)
        assert resp.status_code == 201, resp.content

    def test_assigned_only_and_transitions_with_evidence(self):
        assigned = self.create(user=self.reporter)
        unassigned = self.create(description="Not routed")
        self.assign(assigned["publicId"])
        queue = self.client.get("/api/v1/agency/reports/", **auth(self.officer)).json()
        self.assertEqual([r["publicId"] for r in queue["results"]], [assigned["publicId"]])
        detail = self.client.get(f"/api/v1/agency/reports/{unassigned['publicId']}/",
                                 **auth(self.officer))
        self.assertEqual(detail.status_code, 404)
        url = f"/api/v1/agency/reports/{assigned['publicId']}/transition/"
        publish_attempt = self.post(url, {"toStatus": "under_review", "reason": "x",
                                          "visibility": "approved"}, self.officer)
        self.assertEqual(publish_attempt.status_code, 403)
        no_reason = self.post(url, {"toStatus": "under_review"}, self.officer)
        self.assertEqual(no_reason.status_code, 400)
        ok = self.post(url, {"toStatus": "under_review", "reason": "acknowledged in CivicAlert"},
                       self.officer)
        self.assertEqual(ok.status_code, 200)
        self.post(url, {"toStatus": "in_progress", "reason": "crew sent",
                        "publicNote": "Crew dispatched."}, self.officer)
        resolved = self.client.post(url, data={
            "toStatus": "resolved", "reason": "cleared", "publicNote": "Drain cleared.",
            "photo": SimpleUploadedFile("after.jpg", jpeg(), content_type="image/jpeg")},
            **auth(self.officer))
        self.assertEqual(resolved.status_code, 200)
        event = StatusEvent.objects.filter(to_status="resolved").get()
        self.assertEqual(event.actor_id, self.officer.id)
        self.assertEqual(event.source_type, "verified_agency")
        self.assertIsNotNone(event.evidence_media_id)
        # Evidence photo is pending moderation, not auto-public.
        self.assertEqual(event.evidence_media.moderation_status, "pending")

    def test_cannot_resolve_own_report(self):
        own = self.create(user=self.officer)
        self.assign(own["publicId"])
        url = f"/api/v1/agency/reports/{own['publicId']}/transition/"
        self.post(url, {"toStatus": "under_review", "reason": "triage"}, self.officer)
        self.post(url, {"toStatus": "in_progress", "reason": "work",
                        "publicNote": "Working."}, self.officer)
        blocked = self.post(url, {"toStatus": "resolved", "reason": "done",
                                  "publicNote": "Done."}, self.officer)
        self.assertEqual(blocked.status_code, 403)


class NotificationFollowUpTests(WorkflowBase):
    def test_notifications_fail_closed_channels_and_in_app_read(self):
        body = self.create(user=self.reporter)
        self.publish(body["publicId"])
        notes = Notification.objects.filter(report__public_id=body["publicId"])
        self.assertTrue(notes.filter(channel="in_app",
                                     delivery_state="delivered_in_app").exists())
        email = notes.filter(channel="email").get()
        self.assertEqual(email.delivery_state, "skipped_unconfigured")  # never faked sent
        listing = self.client.get("/api/v1/me/notifications/", **auth(self.reporter)).json()
        self.assertGreaterEqual(listing["unread"], 1)
        note_id = listing["results"][0]["id"]
        read = self.post(f"/api/v1/me/notifications/{note_id}/read/", {}, self.reporter)
        self.assertIsNotNone(read.json()["readAt"])
        other = self.post(f"/api/v1/me/notifications/{note_id}/read/", {}, self.mod)
        self.assertEqual(other.status_code, 404)  # isolation

    def test_follow_up_rate_limit_and_queues(self):
        body = self.create(user=self.reporter)
        self.publish(body["publicId"])
        url = f"/api/v1/reports/{body['publicId']}/follow-up/"
        first = self.post(url, {"reason": "still blocked"}, self.reporter)
        self.assertEqual(first.status_code, 201)
        self.assertIn("does not promise agency action", first.json()["message"])
        second = self.post(url, {"reason": "again"}, self.reporter)
        self.assertEqual(second.status_code, 429)
        queue = self.client.get("/api/v1/staff/follow-ups/?status=open",
                                **auth(self.mod)).json()
        self.assertEqual(len(queue["results"]), 1)
        handled = self.post(f"/api/v1/staff/follow-ups/{queue['results'][0]['id']}/handle/",
                            {}, self.mod)
        self.assertEqual(handled.json()["status"], "handled")
        # Unpublished report: anonymous follow-up blocked, secret holder allowed.
        pending = self.create(description="Pending one")
        blocked = self.post(f"/api/v1/reports/{pending['publicId']}/follow-up/", {})
        self.assertEqual(blocked.status_code, 403)
        allowed = self.post(f"/api/v1/reports/{pending['publicId']}/follow-up/",
                            {"trackingSecret": pending["trackingSecret"]})
        self.assertEqual(allowed.status_code, 201)


class AbuseTests(WorkflowBase):
    def test_flagging_rate_limit_and_review_hide(self):
        body = self.create()
        self.publish(body["publicId"])
        url = f"/api/v1/public/reports/{body['publicId']}/flag/"
        first = self.post(url, {"reason": "personal_data", "details": "phone visible"})
        self.assertEqual(first.status_code, 201)
        self.assertEqual(self.post(url, {"reason": "spam"}).status_code, 429)
        flags = self.client.get("/api/v1/staff/moderation/flags/?status=open",
                                **auth(self.mod)).json()
        self.assertEqual(len(flags["results"]), 1)
        review = self.post(
            f"/api/v1/staff/moderation/flags/{flags['results'][0]['id']}/review/",
            {"outcome": "actioned", "hideReport": True, "reason": "personal data confirmed"},
            self.mod)
        self.assertEqual(review.status_code, 200)
        self.assertEqual(Report.objects.get(public_id=body["publicId"]).visibility,
                         Visibility.HIDDEN)
        self.assertEqual(ModerationFlag.objects.get().status, "actioned")

    def test_spam_controls_on_create(self):
        honeypot = self.post("/api/v1/reports/", {
            "category": "flooding", "description": "Flood", "lat": 6.5, "lng": 3.4,
            "state": "Lagos", "website": "https://spam.example"})
        self.assertEqual(honeypot.status_code, 400)
        links = self.post("/api/v1/reports/", {
            "category": "flooding", "lat": 6.5, "lng": 3.4, "state": "Lagos",
            "description": "http://a http://b http://c http://d"})
        self.assertEqual(links.status_code, 400)
        self.assertEqual(Report.objects.count(), 0)

    def test_audit_viewer_scoped(self):
        body = self.create()
        self.publish(body["publicId"])
        rows = self.client.get("/api/v1/admin/audit/?action=moderation.approve",
                               **auth(self.admin)).json()
        self.assertEqual(rows["total"], 1)
        denied = self.client.get("/api/v1/admin/audit/", **auth(self.mod))
        self.assertEqual(denied.status_code, 403)


class NipostPilotContactTests(WorkflowBase):
    def test_nipost_fail_closed_and_manual_postcode_unverified(self):
        resp = self.post("/api/v1/postcodes/lookup/", {"postcode": "100001"})
        self.assertEqual(resp.status_code, 503)
        self.assertEqual(resp.json()["verificationStatus"], "unavailable")
        body = self.create()
        report = Report.objects.get(public_id=body["publicId"])
        self.assertEqual(report.postcode_raw, "100001")
        self.assertEqual(report.postcode_status, "not_checked")  # never verified

    def test_pilot_and_contact_storage_no_provisioning(self):
        before_roles = RoleAssignment.objects.count()
        pilot = self.post("/api/v1/pilots/requests/", {
            "organizationName": "Example LGA", "contactName": "Ada Officer",
            "contactEmail": "ada@example.gov.ng", "state": "Lagos",
            "message": "We want a pilot."})
        self.assertEqual(pilot.status_code, 201)
        self.assertIn("does not create an account", pilot.json()["message"])
        contact = self.post("/api/v1/contact/", {
            "name": "Citizen", "email": "c@example.ng", "message": "Hello"})
        self.assertEqual(contact.status_code, 201)
        self.assertEqual(PilotRequest.objects.count(), 1)
        self.assertEqual(ContactMessage.objects.count(), 1)
        self.assertEqual(RoleAssignment.objects.count(), before_roles)  # no provisioning
        self.assertFalse(User.objects.filter(email="ada@example.gov.ng").exists())
        inbox = self.client.get("/api/v1/admin/inbox/", **auth(self.admin)).json()
        self.assertEqual(inbox["total"], 2)
        denied = self.client.get("/api/v1/admin/inbox/", **auth(self.mod))
        self.assertEqual(denied.status_code, 403)
        update = self.post(f"/api/v1/admin/inbox/pilot/{pilot.json()['id']}/",
                           {"status": "responded", "responseNote": "Called to verify."},
                           self.admin)
        self.assertEqual(update.json()["status"], "responded")
        self.assertEqual(RoleAssignment.objects.count(), before_roles)


class AnalyticsTests(WorkflowBase):
    def test_counts_demo_exclusion_and_public_stats(self):
        published = self.create(user=self.reporter)
        self.publish(published["publicId"])
        self.create(description="Pending")
        demo = Report.objects.get(public_id=published["publicId"])
        Report.objects.create(
            public_id="CA-DEMO-1", category=demo.category, description="Demo",
            precise_lat=6.5, precise_lng=3.4, public_lat=6.5, public_lng=3.4,
            state="Lagos", visibility=Visibility.APPROVED, is_demo=True,
            tracking_secret_hash="0" * 64)
        stats = self.client.get("/api/v1/public/stats/").json()
        self.assertEqual(stats["totalApproved"], 1)  # demo excluded
        self.assertIn("non-demo", stats["method"])
        analytics = self.client.get("/api/v1/admin/analytics/", **auth(self.admin)).json()
        self.assertEqual(analytics["totalReports"], 2)
        self.assertEqual(analytics["byVisibility"]["approved"], 1)
        self.assertIsNotNone(analytics["medianModerationHours"])
        self.assertTrue(analytics["demoExcluded"])
        denied = self.client.get("/api/v1/admin/analytics/", **auth(self.reporter))
        self.assertEqual(denied.status_code, 403)
