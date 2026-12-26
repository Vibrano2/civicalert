"""Launch-checklist backend tests: permission matrix / IDOR, login
lockout, Turnstile seam, PII-scrubbed logging + client errors, marketing
consent/suppression/unsubscribe, encrypted backup round-trip, passenger
WSGI pattern and X-Robots-Tag."""
import json
import logging
import os
import sqlite3
import sys
import tempfile
import time
from io import StringIO
from pathlib import Path
from unittest.mock import patch

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core import mail
from django.core.cache import cache
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import SimpleTestCase, TestCase, override_settings

from core.launch import make_unsubscribe_token, scrub_pii, PIIScrubbingFilter
from core.models import (PHASE1_CATEGORIES, AuditLog, Category,
                         EmailSuppression, FollowUpRequest, ModerationFlag,
                         Notification, Organization, Report, ReportMedia,
                         Role, RoleAssignment, Visibility)
from core.notifications import notify_reporter, send_marketing_email
from core.services import create_report
from core.tests.test_api import auth, make_user

User = get_user_model()
PASSWORD = "correct-horse-battery"


def fast_user(email, role=None, organization=None, **scope):
    """Token-auth user without password hashing (matrix tests never log in
    with a password, so skip the slow PBKDF2 hash)."""
    user = User.objects.create(username=email, email=email)
    RoleAssignment.objects.create(user=user, role=Role.REPORTER)
    if role:
        assignment = RoleAssignment.objects.create(
            user=user, role=role, organization=organization, **scope)
        return user, assignment
    return user, None


def make_categories():
    for slug, label in PHASE1_CATEGORIES:
        Category.objects.create(slug=slug, label=label)


def make_report(state="Lagos", reporter=None, **fields):
    category = Category.objects.get(slug="flooding")
    report, _secret = create_report(
        category=category, description=f"Flood in {state}.",
        lat=6.5244, lng=3.3792, state=state, lga="Lagos Mainland",
        reporter=reporter, **fields)
    return report


@override_settings(REQUIRE_STAFF_2FA=False, EMAIL_CONFIGURED=False)
class PermissionMatrixTests(TestCase):
    """Representative anon/reporter/scoped-moderator/agency/admin matrix
    across staff, moderation, agency and admin endpoints, plus IDOR."""

    def setUp(self):
        cache.clear()
        make_categories()
        self.org = Organization.objects.create(name="Lagos Waste Unit")
        self.other_org = Organization.objects.create(name="Other Unit")
        self.reporter, _ = fast_user("reporter@example.ng")
        self.other_reporter, _ = fast_user("other@example.ng")
        self.mod_lagos, _ = fast_user("mod-lagos@example.ng", Role.MODERATOR,
                                      scope_state="Lagos")
        self.mod_kano, _ = fast_user("mod-kano@example.ng", Role.MODERATOR,
                                     scope_state="Kano")
        self.officer, _ = fast_user("officer@example.ng", Role.AGENCY_OFFICER,
                                    organization=self.org, scope_state="Lagos")
        self.officer_other, _ = fast_user(
            "officer-other@example.ng", Role.AGENCY_OFFICER,
            organization=self.other_org, scope_state="Lagos")
        self.admin, _ = fast_user("admin@example.ng", Role.ADMIN)
        self.scoped_admin, _ = fast_user("scoped-admin@example.ng", Role.ADMIN,
                                         scope_state="Lagos")
        self.lagos_assigned = make_report(reporter=self.reporter)
        self.lagos_assigned.assigned_organization = self.org
        self.lagos_assigned.save(update_fields=["assigned_organization"])
        self.lagos_unassigned = make_report()
        self.kano = make_report(state="Kano")
        self.actors = {
            "anon": {},
            "reporter": auth(self.reporter),
            "mod_lagos": auth(self.mod_lagos),
            "mod_kano": auth(self.mod_kano),
            "officer": auth(self.officer),
            "officer_other": auth(self.officer_other),
            "admin": auth(self.admin),
            "scoped_admin": auth(self.scoped_admin),
        }
        self.actor_order = list(self.actors)

    def check_matrix(self, rows):
        for url, expected in rows:
            self.assertEqual(len(expected), len(self.actor_order), url)
            for actor, status in zip(self.actor_order, expected):
                with self.subTest(url=url, actor=actor):
                    response = self.client.get(url, **self.actors[actor])
                    self.assertEqual(response.status_code, status, response.content)

    def test_get_permission_matrix(self):
        lagos = self.lagos_assigned.public_id
        unassigned = self.lagos_unassigned.public_id
        kano = self.kano.public_id
        # Columns: anon, reporter, mod_lagos, mod_kano, officer,
        # officer_other, admin, scoped_admin
        self.check_matrix([
            ("/api/v1/staff/reports/",
             [401, 403, 200, 200, 200, 200, 200, 200]),
            (f"/api/v1/staff/reports/{lagos}/",
             [401, 403, 200, 404, 200, 404, 200, 200]),
            (f"/api/v1/staff/reports/{kano}/",
             [401, 403, 404, 200, 404, 404, 200, 404]),
            ("/api/v1/staff/moderation/queue/",
             [401, 403, 200, 200, 403, 403, 200, 200]),
            (f"/api/v1/staff/moderation/reports/{lagos}/",
             [401, 403, 200, 404, 404, 404, 200, 200]),
            ("/api/v1/staff/moderation/flags/",
             [401, 403, 200, 200, 403, 403, 200, 200]),
            ("/api/v1/staff/organizations/",
             [401, 403, 200, 200, 200, 200, 200, 200]),
            ("/api/v1/staff/follow-ups/",
             [401, 403, 200, 200, 200, 200, 200, 200]),
            ("/api/v1/agency/reports/",
             [401, 403, 403, 403, 200, 200, 403, 403]),
            (f"/api/v1/agency/reports/{lagos}/",
             [401, 403, 403, 403, 200, 404, 403, 403]),
            (f"/api/v1/agency/reports/{unassigned}/",
             [401, 403, 403, 403, 404, 404, 403, 403]),
            ("/api/v1/agency/follow-ups/",
             [401, 403, 403, 403, 200, 200, 403, 403]),
            ("/api/v1/admin/audit/",
             [401, 403, 403, 403, 403, 403, 200, 200]),
            ("/api/v1/admin/inbox/",
             [401, 403, 403, 403, 403, 403, 200, 200]),
            ("/api/v1/admin/analytics/",
             [401, 403, 403, 403, 403, 403, 200, 200]),
            ("/api/v1/admin/role-assignments/",
             [401, 403, 403, 403, 403, 403, 200, 200]),
        ])

    def test_scoped_lists_do_not_leak_cross_scope_reports(self):
        queue = self.client.get("/api/v1/staff/moderation/queue/",
                                **self.actors["mod_lagos"]).json()
        ids = [r["publicId"] for r in queue["results"]]
        self.assertIn(self.lagos_assigned.public_id, ids)
        self.assertNotIn(self.kano.public_id, ids)
        agency = self.client.get("/api/v1/agency/reports/",
                                 **self.actors["officer"]).json()
        self.assertEqual([r["publicId"] for r in agency["results"]],
                         [self.lagos_assigned.public_id])

    def test_write_actions_cross_scope_and_role(self):
        def post(url, payload, actor):
            return self.client.post(url, data=json.dumps(payload),
                                    content_type="application/json",
                                    **self.actors[actor])
        approve_kano = f"/api/v1/staff/moderation/reports/{self.kano.public_id}/approve/"
        self.assertEqual(post(approve_kano, {"reason": "x"}, "anon").status_code, 401)
        self.assertEqual(post(approve_kano, {"reason": "x"}, "reporter").status_code, 403)
        self.assertEqual(post(approve_kano, {"reason": "x"}, "mod_lagos").status_code, 404)
        approve_lagos = (f"/api/v1/staff/moderation/reports/"
                         f"{self.lagos_assigned.public_id}/approve/")
        self.assertEqual(post(approve_lagos, {"reason": "x"}, "officer").status_code, 404)
        agency_url = (f"/api/v1/agency/reports/"
                      f"{self.lagos_unassigned.public_id}/transition/")
        self.assertEqual(post(agency_url, {"toStatus": "under_review",
                                           "reason": "x"}, "officer").status_code, 404)
        self.assertEqual(post("/api/v1/admin/inbox/pilot/1/",
                              {"status": "read"}, "mod_lagos").status_code, 403)
        self.assertEqual(Report.objects.get(pk=self.kano.pk).visibility,
                         Visibility.PENDING_REVIEW)

    def test_idor_notifications_media_and_my_reports(self):
        note = Notification.objects.create(
            recipient=self.reporter, kind="status_change", title="Update")
        read_url = f"/api/v1/me/notifications/{note.id}/read/"
        other = self.client.post(read_url, data="{}", content_type="application/json",
                                 **auth(self.other_reporter))
        self.assertEqual(other.status_code, 404)
        self.assertIsNone(Notification.objects.get(pk=note.pk).read_at)

        media = ReportMedia.objects.create(
            report=self.lagos_assigned, private_path="missing.jpg",
            content_type="image/jpeg", size_bytes=10, sha256="0" * 64)
        download = f"/api/v1/media/{media.id}/download/"
        self.assertEqual(self.client.get(download).status_code, 403)
        self.assertEqual(self.client.get(
            download, **auth(self.other_reporter)).status_code, 403)
        self.assertEqual(self.client.get(
            download, **auth(self.mod_kano)).status_code, 403)
        # Owner passes authorization (file itself is absent in this fixture).
        self.assertEqual(self.client.get(
            download, **auth(self.reporter)).status_code, 404)

        mine = self.client.get("/api/v1/me/reports/", **auth(self.reporter)).json()
        self.assertEqual([r["publicId"] for r in mine["results"]],
                         [self.lagos_assigned.public_id])
        theirs = self.client.get("/api/v1/me/reports/",
                                 **auth(self.other_reporter)).json()
        self.assertEqual(theirs["total"], 0)

    def test_follow_up_and_flag_review_cross_scope(self):
        kano_follow = FollowUpRequest.objects.create(
            report=self.kano, identity_hash="a" * 64, reason="still there")
        handle = f"/api/v1/staff/follow-ups/{kano_follow.id}/handle/"
        denied = self.client.post(handle, data="{}", content_type="application/json",
                                  **self.actors["mod_lagos"])
        self.assertEqual(denied.status_code, 404)
        self.assertEqual(FollowUpRequest.objects.get(pk=kano_follow.pk).status, "open")

        flag = ModerationFlag.objects.create(
            report=self.lagos_assigned, identity_hash="b" * 64, reason="spam")
        review = f"/api/v1/staff/moderation/flags/{flag.id}/review/"
        denied = self.client.post(
            review, data=json.dumps({"outcome": "dismissed", "reason": "x"}),
            content_type="application/json", **self.actors["mod_kano"])
        self.assertEqual(denied.status_code, 404)
        self.assertEqual(ModerationFlag.objects.get(pk=flag.pk).status, "open")

    def test_role_revoke_cross_scope_and_self(self):
        target, _ = fast_user("target@example.ng")
        grant = RoleAssignment.objects.create(
            user=target, role=Role.MODERATOR, scope_state="Lagos",
            granted_by=self.admin)
        url = f"/api/v1/admin/role-assignments/{grant.id}/"
        denied = self.client.delete(url, **self.actors["scoped_admin"])
        self.assertEqual(denied.status_code, 403)  # not their grant
        self.assertTrue(RoleAssignment.objects.get(pk=grant.pk).is_active)
        own = RoleAssignment.objects.get(user=self.admin, role=Role.ADMIN)
        self_revoke = self.client.delete(
            f"/api/v1/admin/role-assignments/{own.id}/", **self.actors["admin"])
        self.assertEqual(self_revoke.status_code, 403)
        ok = self.client.delete(url, **self.actors["admin"])
        self.assertEqual(ok.status_code, 200)
        self.assertFalse(RoleAssignment.objects.get(pk=grant.pk).is_active)


@override_settings(REQUIRE_STAFF_2FA=False, LOGIN_LOCKOUT_MAX_ATTEMPTS=3,
                   LOGIN_LOCKOUT_WINDOW_SECONDS=900)
class LoginLockoutTests(TestCase):
    def setUp(self):
        cache.clear()
        make_categories()
        self.user = make_user("citizen@example.ng", password=PASSWORD)

    def login(self, email, password, ip="203.0.113.10"):
        return self.client.post(
            "/api/v1/auth/login/",
            data=json.dumps({"email": email, "password": password}),
            content_type="application/json", REMOTE_ADDR=ip)

    def test_lockout_generic_error_success_clears_and_ip_scoped(self):
        # Two failures, then success clears the counter.
        self.assertEqual(self.login("citizen@example.ng", "wrong-1").status_code, 401)
        self.assertEqual(self.login("citizen@example.ng", "wrong-2").status_code, 401)
        self.assertEqual(self.login("citizen@example.ng", PASSWORD).status_code, 200)
        # Three fresh failures lock email+IP; correct password now rejected
        # with the identical generic error as a wrong password.
        wrong = None
        for i in range(3):
            wrong = self.login("citizen@example.ng", f"wrong-{i}")
            self.assertEqual(wrong.status_code, 401)
        locked = self.login("citizen@example.ng", PASSWORD)
        self.assertEqual(locked.status_code, 401)
        self.assertEqual(locked.json()["code"], "invalid_credentials")
        self.assertEqual(locked.json()["message"], wrong.json()["message"])
        # A different IP is a different counter and can still sign in.
        self.assertEqual(self.login("citizen@example.ng", PASSWORD,
                                    ip="203.0.113.99").status_code, 200)
        # Unknown accounts get the same generic response (no enumeration).
        unknown = self.login("nobody@example.ng", "whatever-123")
        self.assertEqual(unknown.status_code, 401)
        self.assertEqual(unknown.json()["message"], wrong.json()["message"])
        # Audit events exist and never contain the password or raw email.
        failures = AuditLog.objects.filter(action="auth.login_failed")
        self.assertGreaterEqual(failures.count(), 5)
        dumped = json.dumps([f.details for f in failures])
        self.assertNotIn(PASSWORD, dumped)
        self.assertNotIn("wrong-", dumped)
        self.assertNotIn("citizen@example.ng", dumped)
        self.assertTrue(AuditLog.objects.filter(action="auth.login_locked").exists())


@override_settings(REQUIRE_STAFF_2FA=False, EMAIL_CONFIGURED=False)
class TurnstileTests(TestCase):
    def setUp(self):
        cache.clear()
        make_categories()

    def post(self, url, payload):
        return self.client.post(url, data=json.dumps(payload),
                                content_type="application/json")

    @override_settings(TURNSTILE_SECRET_KEY="test-secret")
    def test_missing_token_rejects_all_gated_endpoints(self):
        report = make_report()
        report.visibility = Visibility.APPROVED
        report.save(update_fields=["visibility"])
        cases = [
            ("/api/v1/auth/register/",
             {"email": "new@example.ng", "password": PASSWORD}),
            ("/api/v1/auth/login/",
             {"email": "new@example.ng", "password": PASSWORD}),
            ("/api/v1/auth/otp/request/", {"email": "new@example.ng"}),
            ("/api/v1/reports/", {"category": "flooding", "description": "Flood",
                                  "lat": 6.5, "lng": 3.4, "state": "Lagos"}),
            ("/api/v1/pilots/requests/",
             {"organizationName": "Org", "contactName": "Ada",
              "contactEmail": "ada@example.ng"}),
            ("/api/v1/contact/",
             {"name": "Ada", "email": "ada@example.ng", "message": "Hi"}),
            (f"/api/v1/public/reports/{report.public_id}/flag/",
             {"reason": "spam"}),
        ]
        for url, payload in cases:
            with self.subTest(url=url):
                response = self.post(url, payload)
                self.assertEqual(response.status_code, 400, response.content)
                self.assertEqual(response.json()["code"], "turnstile_failed")
        self.assertFalse(User.objects.filter(email="new@example.ng").exists())
        self.assertEqual(Report.objects.count(), 1)  # only the fixture

    @override_settings(TURNSTILE_SECRET_KEY="test-secret")
    def test_valid_token_passes_and_invalid_or_network_error_fails_closed(self):
        with patch("core.launch._post_siteverify",
                   return_value={"success": True}) as verify:
            ok = self.post("/api/v1/auth/register/", {
                "email": "new@example.ng", "password": PASSWORD,
                "turnstileToken": "token-abc"})
            self.assertEqual(ok.status_code, 201)
            verify.assert_called_once()
            # Cloudflare's own field name is accepted too.
            contact = self.post("/api/v1/contact/", {
                "name": "Ada", "email": "ada@example.ng", "message": "Hi",
                "cf-turnstile-response": "token-abc"})
            self.assertEqual(contact.status_code, 201)
        with patch("core.launch._post_siteverify",
                   return_value={"success": False}):
            denied = self.post("/api/v1/auth/login/", {
                "email": "new@example.ng", "password": PASSWORD,
                "turnstileToken": "bad-token"})
            self.assertEqual(denied.status_code, 400)
        with patch("core.launch._post_siteverify", side_effect=OSError("down")):
            denied = self.post("/api/v1/reports/", {
                "category": "flooding", "description": "Flood", "lat": 6.5,
                "lng": 3.4, "state": "Lagos", "turnstileToken": "token-abc"})
            self.assertEqual(denied.status_code, 400)
            self.assertEqual(Report.objects.count(), 0)

    def test_unconfigured_secret_is_noop(self):
        self.assertEqual(settings.TURNSTILE_SECRET_KEY, "")
        response = self.post("/api/v1/auth/register/", {
            "email": "plain@example.ng", "password": PASSWORD})
        self.assertEqual(response.status_code, 201)


class ScrubbingAndClientErrorTests(TestCase):
    def setUp(self):
        cache.clear()
        make_categories()

    def test_scrub_pii_covers_email_phone_token_secret_coords(self):
        raw = ("user citizen@example.ng phone +234 803 123 4567 or 08031234567 "
               "Bearer abc.def.ghi password=hunter2 token: xyz123 "
               "at 6.5244123, 3.3792123 grid 6.52 key "
               "abcdefghijklmnopqrstuvwxyz0123456789")
        scrubbed = scrub_pii(raw)
        for leaked in ("citizen@example.ng", "803 123 4567", "08031234567",
                       "abc.def.ghi", "hunter2", "xyz123", "6.5244123",
                       "3.3792123", "abcdefghijklmnopqrstuvwxyz0123456789"):
            self.assertNotIn(leaked, scrubbed)
        self.assertIn("[email]", scrubbed)
        self.assertIn("[phone]", scrubbed)
        self.assertIn("[coord]", scrubbed)
        self.assertIn("6.52", scrubbed)  # public grid pin survives

    def test_logging_filter_scrubs_message_and_traceback(self):
        record = logging.LogRecord(
            "core.test", logging.ERROR, __file__, 1,
            "failed for citizen@example.ng password=%s", ("hunter2",), None)
        try:
            raise ValueError("boom citizen@example.ng")
        except ValueError:
            record.exc_info = sys.exc_info()
        self.assertTrue(PIIScrubbingFilter().filter(record))
        self.assertNotIn("citizen@example.ng", record.getMessage())
        self.assertNotIn("hunter2", record.getMessage())
        self.assertNotIn("citizen@example.ng", record.exc_text)
        # Settings wire the filter and Sentry stays PII-free / optional.
        self.assertEqual(settings.LOGGING["filters"]["pii_scrub"]["()"],
                         "core.launch.PIIScrubbingFilter")
        self.assertEqual(settings.SENTRY_TRACES_SAMPLE_RATE, 0.0)
        requirements = (settings.BASE_DIR / "requirements.txt").read_text().lower()
        self.assertNotIn("sentry", requirements)

    def test_client_errors_scrubbed_logged_only_and_size_capped(self):
        payload = {"message": "Crash for citizen@example.ng at 6.5244123",
                   "stack": "Error password=hunter2\n at app.js:1",
                   "url": "https://civicalert.site/report?email=citizen@example.ng"}
        with self.assertLogs("core.client_errors", level="WARNING") as logs:
            response = self.client.post(
                "/api/v1/client-errors/", data=json.dumps(payload),
                content_type="application/json")
        self.assertEqual(response.status_code, 202)
        self.assertEqual(response["X-Robots-Tag"], "noindex, nofollow")
        joined = "\n".join(logs.output)
        self.assertNotIn("citizen@example.ng", joined)
        self.assertNotIn("hunter2", joined)
        self.assertNotIn("6.5244123", joined)
        oversize = self.client.post(
            "/api/v1/client-errors/",
            data=json.dumps({"message": "x" * 9000}),
            content_type="application/json")
        self.assertEqual(oversize.status_code, 413)

    def test_x_robots_tag_on_api_responses(self):
        response = self.client.get("/api/v1/health/")
        self.assertEqual(response["X-Robots-Tag"], "noindex, nofollow")
        self.assertEqual(response["X-Frame-Options"], "DENY")


@override_settings(REQUIRE_STAFF_2FA=False)
class ConsentMarketingTests(TestCase):
    def setUp(self):
        cache.clear()
        make_categories()
        mail.outbox = []

    def register(self, email, **extra):
        payload = {"email": email, "password": PASSWORD}
        payload.update(extra)
        return self.client.post("/api/v1/auth/register/",
                                data=json.dumps(payload),
                                content_type="application/json")

    def test_register_consent_opt_in_and_attribution_sanitized(self):
        response = self.register(
            "optin@example.ng", marketingEmailConsent=True, phoneConsent=True,
            utm_campaign="launch",
            attribution={"utm_source": "radio", "landingPage": "/report",
                         "referrer": "https://example.ng/", "gclid": "drop-me",
                         "email": "leak@example.ng", "evil": "drop"})
        self.assertEqual(response.status_code, 201)
        user = User.objects.get(email="optin@example.ng")
        self.assertTrue(user.marketing_email_consent)
        self.assertIsNotNone(user.marketing_consent_at)
        self.assertTrue(user.phone_consent)
        self.assertIsNotNone(user.phone_consent_at)
        self.assertEqual(user.attribution, {
            "utm_source": "radio", "landingPage": "/report",
            "referrer": "https://example.ng/", "utm_campaign": "launch"})

        self.register("default@example.ng")  # unchecked = no consent
        plain = User.objects.get(email="default@example.ng")
        self.assertFalse(plain.marketing_email_consent)
        self.assertIsNone(plain.marketing_consent_at)
        self.assertFalse(plain.phone_consent)
        self.assertEqual(plain.attribution, {})

    @override_settings(EMAIL_CONFIGURED=True,
                       EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
                       DEFAULT_FROM_EMAIL="noreply@civicalert.site",
                       PUBLIC_API_BASE_URL="https://api.example.test")
    def test_send_marketing_email_gates_and_one_click_headers(self):
        no_consent, _ = fast_user("noconsent@example.ng")
        self.assertEqual(send_marketing_email(no_consent, "News", "Hello"),
                         "refused_no_consent")
        self.assertEqual(len(mail.outbox), 0)

        consent, _ = fast_user("consent@example.ng")
        consent.marketing_email_consent = True
        consent.save(update_fields=["marketing_email_consent"])
        self.assertEqual(send_marketing_email(consent, "News", "Hello"), "sent")
        self.assertEqual(len(mail.outbox), 1)
        message = mail.outbox[0]
        unsubscribe = message.extra_headers["List-Unsubscribe"]
        self.assertTrue(unsubscribe.startswith(
            "<https://api.example.test/api/v1/unsubscribe/"))
        self.assertEqual(message.extra_headers["List-Unsubscribe-Post"],
                         "List-Unsubscribe=One-Click")
        self.assertIn("/api/v1/unsubscribe/", message.body)

        suppressed, _ = fast_user("suppressed@example.ng")
        suppressed.marketing_email_consent = True
        suppressed.save(update_fields=["marketing_email_consent"])
        EmailSuppression.objects.create(email="Suppressed@Example.ng")
        self.assertEqual(send_marketing_email(suppressed, "News", "Hello"),
                         "refused_suppressed")
        self.assertEqual(len(mail.outbox), 1)

        with override_settings(EMAIL_CONFIGURED=False):
            self.assertEqual(send_marketing_email(consent, "News", "Hello"),
                             "skipped_unconfigured")
        with override_settings(PUBLIC_API_BASE_URL=""):
            self.assertEqual(send_marketing_email(consent, "News", "Hello"),
                             "skipped_unconfigured")
        self.assertEqual(len(mail.outbox), 1)

    @override_settings(EMAIL_CONFIGURED=True,
                       EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
                       DEFAULT_FROM_EMAIL="noreply@civicalert.site")
    def test_transactional_notifications_not_gated_on_marketing_consent(self):
        reporter, _ = fast_user("reporter@example.ng")
        self.assertFalse(reporter.marketing_email_consent)
        report = make_report(reporter=reporter,
                             reporter_contact_private="reporter@example.ng")
        notify_reporter(report, "status_change", "Status", "Your report moved.")
        email_row = Notification.objects.get(report=report, channel="email")
        self.assertEqual(email_row.delivery_state, "sent")
        self.assertEqual(len(mail.outbox), 1)

    @override_settings(EMAIL_CONFIGURED=True,
                       EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
                       DEFAULT_FROM_EMAIL="noreply@civicalert.site",
                       PUBLIC_API_BASE_URL="https://api.example.test")
    def test_unsubscribe_get_confirms_post_suppresses_idempotent(self):
        user, _ = fast_user("member@example.ng")
        user.marketing_email_consent = True
        user.save(update_fields=["marketing_email_consent"])
        url = f"/api/v1/unsubscribe/{make_unsubscribe_token(user.email, user.id)}/"

        confirm = self.client.get(url)
        self.assertEqual(confirm.status_code, 200)
        self.assertFalse(confirm.json()["unsubscribed"])
        self.assertNotIn("member@example.ng", confirm.content.decode())
        user.refresh_from_db()
        self.assertTrue(user.marketing_email_consent)  # GET never unsubscribes
        self.assertFalse(EmailSuppression.objects.exists())

        done = self.client.post(url, data={"List-Unsubscribe": "One-Click"})
        self.assertEqual(done.status_code, 200)
        self.assertTrue(done.json()["unsubscribed"])
        user.refresh_from_db()
        self.assertFalse(user.marketing_email_consent)
        self.assertEqual(EmailSuppression.objects.filter(
            email="member@example.ng").count(), 1)
        again = self.client.post(url, data={"List-Unsubscribe": "One-Click"})
        self.assertEqual(again.status_code, 200)
        self.assertEqual(EmailSuppression.objects.count(), 1)

        # Even if consent is switched back on, suppression still blocks.
        user.marketing_email_consent = True
        user.save(update_fields=["marketing_email_consent"])
        self.assertEqual(send_marketing_email(user, "News", "Hello"),
                         "refused_suppressed")

        bad = "/api/v1/unsubscribe/not-a-real-token/"
        self.assertEqual(self.client.get(bad).status_code, 400)
        self.assertEqual(self.client.post(bad, data={}).status_code, 400)


class BackupRestoreTests(SimpleTestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix="civicalert-backup-test-")
        self.addCleanup(self.tmp.cleanup)
        root = Path(self.tmp.name)
        self.db_file = root / "source.sqlite3"
        conn = sqlite3.connect(self.db_file)
        conn.execute("CREATE TABLE marker (value TEXT)")
        conn.execute("INSERT INTO marker VALUES ('hello-backup')")
        conn.commit()
        conn.close()
        self.media_root = root / "media"
        (self.media_root / "2026").mkdir(parents=True)
        (self.media_root / "2026" / "evidence.txt").write_text("evidence-bytes")
        self.output_dir = root / "backups"

    def backup(self, **overrides):
        options = {"output_dir": str(self.output_dir),
                   "database_file": str(self.db_file),
                   "include_media": True,
                   "media_root": str(self.media_root),
                   "stdout": StringIO()}
        options.update(overrides)
        call_command("backup_data", **options)
        files = sorted(self.output_dir.glob("civicalert-backup-*.tar.gz.enc"))
        self.assertEqual(len(files), 1)
        return files[0], options["stdout"].getvalue()

    def test_encrypted_round_trip_with_media_and_retention(self):
        self.output_dir.mkdir(parents=True)
        old = self.output_dir / "civicalert-backup-20200101T000000Z.tar.gz.enc"
        old.write_bytes(b"old")
        old_time = time.time() - 40 * 86400
        os.utime(old, (old_time, old_time))
        with patch.dict(os.environ, {"BACKUP_PASSPHRASE": "test-passphrase-123"}):
            backup_file, output = self.backup(retention_days=30)
            self.assertNotIn("test-passphrase-123", output)
            self.assertFalse(old.exists())  # pruned past retention
            encrypted = backup_file.read_bytes()
            self.assertNotIn(b"hello-backup", encrypted)
            self.assertNotIn(b"SQLite format 3", encrypted)

            root = Path(self.tmp.name)
            target_db = root / "restored.sqlite3"
            restored_media = root / "restored-media"
            out = StringIO()
            call_command("restore_data", str(backup_file),
                         target_db=str(target_db),
                         media_root=str(restored_media), stdout=out)
            self.assertIn("verified by SHA-256", out.getvalue())
            conn = sqlite3.connect(target_db)
            self.assertEqual(
                conn.execute("SELECT value FROM marker").fetchone()[0],
                "hello-backup")
            conn.close()
            self.assertEqual(
                (restored_media / "2026" / "evidence.txt").read_text(),
                "evidence-bytes")
            # Overwrite refuses without --force, succeeds with it.
            with self.assertRaises(CommandError):
                call_command("restore_data", str(backup_file),
                             target_db=str(target_db), stdout=StringIO())
            call_command("restore_data", str(backup_file), force=True,
                         target_db=str(target_db), stdout=StringIO())

    def test_refuses_without_passphrase_and_wrong_passphrase_fails(self):
        env = {k: v for k, v in os.environ.items() if k != "BACKUP_PASSPHRASE"}
        with patch.dict(os.environ, env, clear=True):
            with self.assertRaises(CommandError):
                self.backup()
        with patch.dict(os.environ, {"BACKUP_PASSPHRASE": "right-passphrase"}):
            backup_file, _ = self.backup()
        target = Path(self.tmp.name) / "should-not-exist.sqlite3"
        with patch.dict(os.environ, {"BACKUP_PASSPHRASE": "wrong-passphrase"}):
            with self.assertRaises(CommandError):
                call_command("restore_data", str(backup_file),
                             target_db=str(target), stdout=StringIO())
        self.assertFalse(target.exists())


class LaunchFileContractTests(SimpleTestCase):
    def test_passenger_wsgi_direct_pattern_and_venv_discovery(self):
        text = (settings.BASE_DIR / "passenger_wsgi.py").read_text()
        self.assertIn("get_wsgi_application", text)
        self.assertIn("VIRTUAL_ENV", text)
        self.assertIn('"virtualenv"', text)
        self.assertIn("site-packages", text)
        self.assertIn("Selector-recursion", text)
        self.assertNotIn("import passenger_wsgi", text)
        self.assertNotIn("from passenger_wsgi", text)

    def test_env_example_documents_launch_variables(self):
        text = (settings.BASE_DIR / ".env.example").read_text()
        for name in ("TURNSTILE_SECRET_KEY", "SENTRY_DSN", "BACKUP_PASSPHRASE",
                     "BACKUP_DIR", "BACKUP_RETENTION_DAYS",
                     "PUBLIC_API_BASE_URL", "LOGIN_LOCKOUT_MAX_ATTEMPTS",
                     "LOGIN_LOCKOUT_WINDOW_SECONDS"):
            self.assertIn(name, text)
        self.assertIn("pip install sentry-sdk", text)
