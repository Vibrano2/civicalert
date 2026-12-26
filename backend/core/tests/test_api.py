import io
import json
import re
import tempfile
import time

from django.contrib.auth import get_user_model
from django.core import mail
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import TestCase, override_settings
from PIL import Image

from core.auth_views import issue_token
from core.models import (PHASE1_CATEGORIES, AuditLog, Category, Report,
                         Role, RoleAssignment, StatusEvent, Visibility)
from core.security import _totp_at

User = get_user_model()
MEDIA_TMP = tempfile.mkdtemp(prefix="civicalert-test-media-")


def make_categories():
    for slug, label in PHASE1_CATEGORIES:
        Category.objects.create(slug=slug, label=label)


def make_user(email, password="correct-horse-battery", role=None, **scope):
    user = User.objects.create_user(username=email, email=email, password=password)
    RoleAssignment.objects.create(user=user, role=Role.REPORTER)
    if role:
        assignment = RoleAssignment.objects.create(user=user, role=role, **{
            k: v for k, v in scope.items() if k != "categories"})
        if scope.get("categories"):
            assignment.categories.set(scope["categories"])
    return user


def auth(user, totp_verified=True):
    return {"HTTP_AUTHORIZATION": f"Bearer {issue_token(user, totp_verified=totp_verified)}"}


def jpeg_bytes(with_exif=False):
    image = Image.new("RGB", (64, 48), (20, 120, 60))
    buffer = io.BytesIO()
    if with_exif:
        exif = Image.Exif()
        exif[271] = "TestCamera"  # Make
        exif[306] = "2026:12:25 10:00:00"  # DateTime
        image.save(buffer, format="JPEG", exif=exif.tobytes())
    else:
        image.save(buffer, format="JPEG")
    return buffer.getvalue()


@override_settings(PRIVATE_MEDIA_ROOT=MEDIA_TMP, REQUIRE_STAFF_2FA=False)
class ReportFlowTests(TestCase):
    def setUp(self):
        cache.clear()
        make_categories()
        self.moderator = make_user("mod@example.ng", role=Role.MODERATOR, scope_state="Lagos")

    def create_report(self, **overrides):
        payload = {
            "category": "blocked-drainage", "description": "Drain blocked with waste.",
            "lat": 6.5244123, "lng": 3.3792123, "state": "Lagos", "lga": "Lagos Mainland",
            "address": "12 Secret Street", "reporterName": "Hidden Person",
            "reporterContact": "hidden@example.ng", "hidePublicName": True,
        }
        payload.update(overrides)
        return self.client.post("/api/v1/reports/", data=json.dumps(payload),
                                content_type="application/json")

    def test_health_and_categories(self):
        self.assertEqual(self.client.get("/api/v1/health/").json()["status"], "ok")
        rows = self.client.get("/api/v1/categories/").json()["results"]
        self.assertEqual(len(rows), 6)

    def test_create_is_pending_unpublished_and_public_gate_holds(self):
        response = self.create_report()
        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertEqual(body["visibility"], "pending_review")
        self.assertTrue(body["trackingSecret"])
        self.assertEqual(self.client.get("/api/v1/public/reports/").json()["total"], 0)
        detail = self.client.get(f"/api/v1/public/reports/{body['publicId']}/")
        self.assertEqual(detail.status_code, 404)

    def test_public_projection_privacy_after_approval(self):
        body = self.create_report().json()
        approve = self.client.post(
            f"/api/v1/staff/reports/{body['publicId']}/transition/",
            data=json.dumps({"visibility": "approved", "reason": "reviewed"}),
            content_type="application/json", **auth(self.moderator))
        self.assertEqual(approve.status_code, 200)
        public = self.client.get(f"/api/v1/public/reports/{body['publicId']}/").json()
        dumped = json.dumps(public)
        self.assertEqual(public["publicLocation"], {"lat": 6.52, "lng": 3.38})
        self.assertIsNone(public["reporterName"])
        for leaked in ("6.5244123", "Secret Street", "Hidden Person",
                       "hidden@example.ng", body["trackingSecret"]):
            self.assertNotIn(leaked, dumped)
        report = Report.objects.get(public_id=body["publicId"])
        self.assertNotIn(report.tracking_secret_hash, dumped)
        self.assertEqual(public["isDemo"], False)

    def test_tracking_secret_wrong_fails_correct_works(self):
        body = self.create_report().json()
        wrong = self.client.post(f"/api/v1/reports/{body['publicId']}/track/",
                                 data=json.dumps({"trackingSecret": "wrong-secret"}),
                                 content_type="application/json")
        self.assertEqual(wrong.status_code, 403)
        right = self.client.post(f"/api/v1/reports/{body['publicId']}/track/",
                                 data=json.dumps({"trackingSecret": body["trackingSecret"]}),
                                 content_type="application/json")
        self.assertEqual(right.status_code, 200)
        self.assertEqual(right.json()["visibility"], "pending_review")
        self.assertAlmostEqual(right.json()["preciseLocation"]["lat"], 6.5244123)

    def test_idempotent_create_does_not_reissue_secret(self):
        headers = {"HTTP_IDEMPOTENCY_KEY": "retry-1"}
        payload = {"category": "flooding", "description": "Flooded street.",
                   "lat": 6.5, "lng": 3.4, "state": "Lagos"}
        first = self.client.post("/api/v1/reports/", data=json.dumps(payload),
                                 content_type="application/json", **headers)
        second = self.client.post("/api/v1/reports/", data=json.dumps(payload),
                                  content_type="application/json", **headers)
        self.assertEqual(first.json()["publicId"], second.json()["publicId"])
        self.assertNotIn("trackingSecret", second.json())
        self.assertEqual(Report.objects.count(), 1)

    def test_status_provenance_and_transition_rules(self):
        body = self.create_report().json()
        url = f"/api/v1/staff/reports/{body['publicId']}/transition/"
        headers = auth(self.moderator)
        # Illegal jump submitted -> resolved
        bad = self.client.post(url, data=json.dumps(
            {"toStatus": "resolved", "publicNote": "done"}),
            content_type="application/json", **headers)
        self.assertEqual(bad.status_code, 409)
        ok = self.client.post(url, data=json.dumps(
            {"toStatus": "under_review", "visibility": "approved", "reason": "triaged"}),
            content_type="application/json", **headers)
        self.assertEqual(ok.status_code, 200)
        # in_progress requires documented activity
        no_note = self.client.post(url, data=json.dumps({"toStatus": "in_progress"}),
                                   content_type="application/json", **headers)
        self.assertEqual(no_note.status_code, 409)
        self.client.post(url, data=json.dumps(
            {"toStatus": "in_progress", "publicNote": "Crew dispatched (recorded action)."}),
            content_type="application/json", **headers)
        resolved = self.client.post(url, data=json.dumps(
            {"toStatus": "resolved", "publicNote": "Drain cleared; outcome recorded."}),
            content_type="application/json", **headers)
        self.assertEqual(resolved.status_code, 200)
        events = StatusEvent.objects.filter(report__public_id=body["publicId"],
                                            event_type="status_change")
        self.assertEqual([e.to_status for e in events],
                         ["under_review", "in_progress", "resolved"])
        self.assertTrue(all(e.actor_id == self.moderator.id for e in events))
        self.assertTrue(all(e.source_type == "civicalert_moderator" for e in events))
        public = self.client.get(f"/api/v1/public/reports/{body['publicId']}/").json()
        self.assertEqual(public["status"], "resolved")

    def test_events_and_audit_are_immutable(self):
        body = self.create_report().json()
        event = StatusEvent.objects.get(report__public_id=body["publicId"])
        event.public_note = "tampered"
        with self.assertRaises(ValueError):
            event.save()
        with self.assertRaises(ValueError):
            event.delete()
        log = AuditLog.objects.first()
        with self.assertRaises(ValueError):
            log.delete()

    def test_demo_seed_segregated_and_labelled(self):
        call_command("seed_demo")
        self.assertEqual(self.client.get("/api/v1/public/reports/").json()["total"], 0)
        with_demo = self.client.get("/api/v1/public/reports/?includeDemo=1").json()
        self.assertEqual(with_demo["total"], 2)
        self.assertTrue(all(r["isDemo"] for r in with_demo["results"]))


@override_settings(PRIVATE_MEDIA_ROOT=MEDIA_TMP, REQUIRE_STAFF_2FA=False)
class MediaTests(TestCase):
    def setUp(self):
        cache.clear()
        make_categories()
        self.moderator = make_user("mod@example.ng", role=Role.MODERATOR, scope_state="Lagos")
        response = self.client.post("/api/v1/reports/", data={
            "category": "flooding", "description": "Flooded.", "lat": "6.5244123",
            "lng": "3.3792123", "state": "Lagos",
            "photos": SimpleUploadedFile("evidence.jpg", jpeg_bytes(with_exif=True),
                                         content_type="image/jpeg"),
        })
        self.assertEqual(response.status_code, 201)
        self.body = response.json()
        self.report = Report.objects.get(public_id=self.body["publicId"])
        self.media = self.report.media.get()

    def test_exif_stripped_on_store(self):
        from pathlib import Path
        from django.conf import settings
        stored = Path(settings.PRIVATE_MEDIA_ROOT) / self.media.private_path
        image = Image.open(stored)
        self.assertEqual(len(image.getexif()), 0)

    def test_private_media_requires_authorization(self):
        url = f"/api/v1/media/{self.media.id}/download/"
        self.assertEqual(self.client.get(url).status_code, 403)
        ok = self.client.get(url, HTTP_X_TRACKING_SECRET=self.body["trackingSecret"])
        self.assertEqual(ok.status_code, 200)
        b"".join(ok.streaming_content)

    def test_signed_url_after_publication(self):
        # Explicit media moderation (slice 3): publishing no longer
        # auto-approves pending media, so approve the photo first.
        blocked = self.client.post(f"/api/v1/staff/reports/{self.body['publicId']}/transition/",
                                   data=json.dumps({"visibility": "approved"}),
                                   content_type="application/json", **auth(self.moderator))
        self.assertEqual(blocked.status_code, 409)
        media_ok = self.client.post(
            f"/api/v1/staff/moderation/reports/{self.body['publicId']}/media/{self.media.id}/",
            data=json.dumps({"decision": "approved", "reason": "evidence checked"}),
            content_type="application/json", **auth(self.moderator))
        self.assertEqual(media_ok.status_code, 200)
        self.client.post(f"/api/v1/staff/reports/{self.body['publicId']}/transition/",
                         data=json.dumps({"visibility": "approved"}),
                         content_type="application/json", **auth(self.moderator))
        public = self.client.get(f"/api/v1/public/reports/{self.body['publicId']}/").json()
        self.assertEqual(len(public["media"]), 1)
        download = self.client.get(public["media"][0]["downloadUrl"])
        self.assertEqual(download.status_code, 200)
        b"".join(download.streaming_content)
        tampered = public["media"][0]["downloadUrl"] + "00"
        self.assertEqual(self.client.get(tampered).status_code, 403)

    def test_magic_byte_validation_rejects_fake_image(self):
        response = self.client.post(
            f"/api/v1/reports/{self.body['publicId']}/media/",
            data={"photo": SimpleUploadedFile("evil.jpg", b"not an image at all",
                                              content_type="image/jpeg")},
            HTTP_X_TRACKING_SECRET=self.body["trackingSecret"])
        self.assertEqual(response.status_code, 400)

    @override_settings(MAX_UPLOAD_BYTES=1024)
    def test_oversize_rejected(self):
        big = jpeg_bytes() + b"\x00" * 4096
        response = self.client.post(
            f"/api/v1/reports/{self.body['publicId']}/media/",
            data={"photo": SimpleUploadedFile("big.jpg", big, content_type="image/jpeg")},
            HTTP_X_TRACKING_SECRET=self.body["trackingSecret"])
        self.assertEqual(response.status_code, 400)


@override_settings(PRIVATE_MEDIA_ROOT=MEDIA_TMP, REQUIRE_STAFF_2FA=False)
class ScopeAndRoleTests(TestCase):
    def setUp(self):
        cache.clear()
        make_categories()
        self.lagos_mod = make_user("lagos-mod@example.ng", role=Role.MODERATOR, scope_state="Lagos")
        self.kano_report = self._report("Kano")
        self.lagos_report = self._report("Lagos")

    def _report(self, state):
        response = self.client.post("/api/v1/reports/", data=json.dumps({
            "category": "flooding", "description": f"Flood in {state}.",
            "lat": 6.5, "lng": 3.4, "state": state}), content_type="application/json")
        return response.json()["publicId"]

    def test_scoped_staff_cannot_read_or_act_outside_scope(self):
        headers = auth(self.lagos_mod)
        listing = self.client.get("/api/v1/staff/reports/", **headers).json()
        self.assertEqual([r["publicId"] for r in listing["results"]], [self.lagos_report])
        detail = self.client.get(f"/api/v1/staff/reports/{self.kano_report}/", **headers)
        self.assertEqual(detail.status_code, 404)
        act = self.client.post(f"/api/v1/staff/reports/{self.kano_report}/transition/",
                               data=json.dumps({"visibility": "approved"}),
                               content_type="application/json", **headers)
        self.assertEqual(act.status_code, 404)
        self.assertEqual(Report.objects.get(public_id=self.kano_report).visibility,
                         Visibility.PENDING_REVIEW)

    def test_category_scope_isolation(self):
        flooding = Category.objects.get(slug="flooding")
        scoped = make_user("cat-mod@example.ng", role=Role.MODERATOR,
                           scope_state="Lagos", categories=[flooding])
        other = self.client.post("/api/v1/reports/", data=json.dumps({
            "category": "water-pollution", "description": "Polluted well.",
            "lat": 6.5, "lng": 3.4, "state": "Lagos"}), content_type="application/json").json()
        detail = self.client.get(f"/api/v1/staff/reports/{other['publicId']}/", **auth(scoped))
        self.assertEqual(detail.status_code, 404)

    def test_agency_officer_cannot_publish(self):
        officer = make_user("officer@example.ng", role=Role.AGENCY_OFFICER, scope_state="Lagos")
        response = self.client.post(
            f"/api/v1/staff/reports/{self.lagos_report}/transition/",
            data=json.dumps({"visibility": "approved"}),
            content_type="application/json", **auth(officer))
        self.assertEqual(response.status_code, 403)

    def test_self_escalation_and_scoped_admin_limits(self):
        admin = make_user("admin@example.ng", role=Role.ADMIN)  # nationwide
        scoped_admin = make_user("lagos-admin@example.ng", role=Role.ADMIN, scope_state="Lagos")
        target = make_user("target@example.ng")
        url = "/api/v1/admin/role-assignments/"
        # Self-grant blocked even for nationwide admin
        self_grant = self.client.post(url, data=json.dumps(
            {"email": "admin@example.ng", "role": "admin"}),
            content_type="application/json", **auth(admin))
        self.assertEqual(self_grant.status_code, 403)
        # Scoped admin cannot grant admin, nor outside Lagos
        grant_admin = self.client.post(url, data=json.dumps(
            {"email": "target@example.ng", "role": "admin", "scopeState": "Lagos"}),
            content_type="application/json", **auth(scoped_admin))
        self.assertEqual(grant_admin.status_code, 403)
        outside = self.client.post(url, data=json.dumps(
            {"email": "target@example.ng", "role": "moderator", "scopeState": "Kano"}),
            content_type="application/json", **auth(scoped_admin))
        self.assertEqual(outside.status_code, 403)
        inside = self.client.post(url, data=json.dumps(
            {"email": "target@example.ng", "role": "moderator", "scopeState": "Lagos"}),
            content_type="application/json", **auth(scoped_admin))
        self.assertEqual(inside.status_code, 201)
        self.assertTrue(AuditLog.objects.filter(action="role.granted").exists())
        # Reporter cannot grant roles at all
        reporter = make_user("plain@example.ng")
        denied = self.client.post(url, data=json.dumps(
            {"email": "target@example.ng", "role": "moderator"}),
            content_type="application/json", **auth(reporter))
        self.assertEqual(denied.status_code, 403)


@override_settings(PRIVATE_MEDIA_ROOT=MEDIA_TMP, REQUIRE_STAFF_2FA=False)
class AuthTests(TestCase):
    def setUp(self):
        cache.clear()
        make_categories()

    def test_register_login_logout_revocation(self):
        register = self.client.post("/api/v1/auth/register/", data=json.dumps(
            {"email": "citizen@example.ng", "password": "correct-horse-battery"}),
            content_type="application/json")
        self.assertEqual(register.status_code, 201)
        # Duplicate registration: identical response, no token issued
        duplicate = self.client.post("/api/v1/auth/register/", data=json.dumps(
            {"email": "citizen@example.ng", "password": "another-password-1"}),
            content_type="application/json")
        self.assertEqual(duplicate.status_code, 201)
        self.assertEqual(duplicate.json(), register.json())
        login = self.client.post("/api/v1/auth/login/", data=json.dumps(
            {"email": "citizen@example.ng", "password": "correct-horse-battery"}),
            content_type="application/json")
        self.assertEqual(login.status_code, 200)
        token = login.json()["token"]
        headers = {"HTTP_AUTHORIZATION": f"Bearer {token}"}
        self.assertEqual(self.client.get("/api/v1/auth/me/", **headers).status_code, 200)
        self.client.post("/api/v1/auth/logout/", **headers)
        self.assertEqual(self.client.get("/api/v1/auth/me/", **headers).status_code, 401)

    def test_login_wrong_password(self):
        make_user("citizen@example.ng")
        response = self.client.post("/api/v1/auth/login/", data=json.dumps(
            {"email": "citizen@example.ng", "password": "wrong-password"}),
            content_type="application/json")
        self.assertEqual(response.status_code, 401)

    @override_settings(EMAIL_CONFIGURED=False)
    def test_otp_fail_closed_when_smtp_unconfigured(self):
        make_user("citizen@example.ng")
        response = self.client.post("/api/v1/auth/otp/request/", data=json.dumps(
            {"email": "citizen@example.ng"}), content_type="application/json")
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()["code"], "email_unconfigured")

    @override_settings(EMAIL_CONFIGURED=True,
                       EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
                       DEFAULT_FROM_EMAIL="noreply@civicalert.site")
    def test_otp_flow_with_mocked_mail_and_enumeration_safety(self):
        make_user("citizen@example.ng")
        unknown = self.client.post("/api/v1/auth/otp/request/", data=json.dumps(
            {"email": "nobody@example.ng"}), content_type="application/json")
        self.assertEqual(unknown.status_code, 200)
        self.assertEqual(len(mail.outbox), 0)
        known = self.client.post("/api/v1/auth/otp/request/", data=json.dumps(
            {"email": "citizen@example.ng"}), content_type="application/json")
        self.assertEqual(known.json(), unknown.json())
        self.assertEqual(len(mail.outbox), 1)
        code = re.search(r"\b(\d{6})\b", mail.outbox[0].body).group(1)
        wrong = self.client.post("/api/v1/auth/otp/verify/", data=json.dumps(
            {"email": "citizen@example.ng", "code": "000000" if code != "000000" else "111111"}),
            content_type="application/json")
        self.assertEqual(wrong.status_code, 401)
        right = self.client.post("/api/v1/auth/otp/verify/", data=json.dumps(
            {"email": "citizen@example.ng", "code": code}), content_type="application/json")
        self.assertEqual(right.status_code, 200)
        self.assertTrue(right.json()["user"]["emailVerified"])
        # Code is single-use
        reuse = self.client.post("/api/v1/auth/otp/verify/", data=json.dumps(
            {"email": "citizen@example.ng", "code": code}), content_type="application/json")
        self.assertEqual(reuse.status_code, 401)

    def test_totp_enroll_verify_and_staff_gate(self):
        moderator = make_user("mod@example.ng", role=Role.MODERATOR, scope_state="Lagos")
        headers = auth(moderator, totp_verified=False)
        enroll = self.client.post("/api/v1/auth/totp/enroll/", **headers)
        self.assertEqual(enroll.status_code, 200)
        secret = enroll.json()["secret"]
        code = _totp_at(secret, int(time.time()) // 30)
        verify = self.client.post("/api/v1/auth/totp/verify/",
                                  data=json.dumps({"code": code}),
                                  content_type="application/json", **headers)
        self.assertEqual(verify.status_code, 200)
        with override_settings(REQUIRE_STAFF_2FA=True):
            # Same token is now totp_verified, so staff access opens.
            self.assertEqual(self.client.get("/api/v1/staff/reports/", **headers).status_code, 200)
            # A fresh unverified token stays blocked.
            fresh = auth(moderator, totp_verified=False)
            blocked = self.client.get("/api/v1/staff/reports/", **fresh)
            self.assertEqual(blocked.status_code, 403)
            self.assertEqual(blocked.json()["code"], "totp_required")
        # Staff login now demands the authenticator code.
        no_code = self.client.post("/api/v1/auth/login/", data=json.dumps(
            {"email": "mod@example.ng", "password": "correct-horse-battery"}),
            content_type="application/json")
        self.assertEqual(no_code.status_code, 401)
        with_code = self.client.post("/api/v1/auth/login/", data=json.dumps(
            {"email": "mod@example.ng", "password": "correct-horse-battery",
             "totpCode": _totp_at(secret, int(time.time()) // 30)}),
            content_type="application/json")
        self.assertEqual(with_code.status_code, 200)
