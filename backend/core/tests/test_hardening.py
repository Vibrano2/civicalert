"""Slice 12 hardening: security headers, CORS allowlist, bootstrap admin,
canonical category contract (web/mobile must send exactly these slugs)."""
from io import StringIO
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.management import call_command
from django.test import TestCase, override_settings

from core.models import PHASE1_CATEGORIES, Category, Role, RoleAssignment
from core.scope import is_nationwide_admin

User = get_user_model()

CANONICAL_SLUGS = {
    "illegal-dumping", "blocked-drainage", "flooding",
    "sewage-overflow", "water-pollution", "other-environmental",
}


class SecurityHeaderTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_api_responses_carry_security_headers(self):
        response = self.client.get("/api/v1/health/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["X-Frame-Options"], "DENY")
        self.assertEqual(response["X-Content-Type-Options"], "nosniff")
        self.assertIn("frame-ancestors 'none'", response["Content-Security-Policy"])
        self.assertIn("default-src 'none'", response["Content-Security-Policy"])
        self.assertEqual(response["Referrer-Policy"], "same-origin")
        self.assertTrue(response["X-Request-Id"])

    @override_settings(CORS_ALLOWED_ORIGINS=["https://civicalert.site"])
    def test_cors_allowlist_only(self):
        allowed = self.client.get(
            "/api/v1/health/", HTTP_ORIGIN="https://civicalert.site")
        self.assertEqual(
            allowed["Access-Control-Allow-Origin"], "https://civicalert.site")
        denied = self.client.get(
            "/api/v1/health/", HTTP_ORIGIN="https://evil.example")
        self.assertNotIn("Access-Control-Allow-Origin", denied)
        preflight = self.client.options(
            "/api/v1/reports/", HTTP_ORIGIN="https://evil.example")
        self.assertNotIn("Access-Control-Allow-Origin", preflight)


class BootstrapAdminTests(TestCase):
    def test_grants_existing_user_idempotently(self):
        user = User.objects.create_user(
            username="owner@example.ng", email="owner@example.ng",
            password="long-enough-password-1")
        out = StringIO()
        call_command("bootstrap_admin", email="Owner@Example.ng", stdout=out)
        call_command("bootstrap_admin", email="owner@example.ng", stdout=out)
        self.assertTrue(is_nationwide_admin(user))
        self.assertEqual(
            RoleAssignment.objects.filter(
                user=user, role=Role.ADMIN, is_active=True).count(), 1)

    def test_creates_user_with_prompted_password(self):
        with patch("core.management.commands.bootstrap_admin.getpass.getpass",
                   side_effect=["long-enough-password-2"] * 2):
            call_command("bootstrap_admin", email="new@example.ng",
                         stdout=StringIO())
        user = User.objects.get(email="new@example.ng")
        self.assertTrue(user.check_password("long-enough-password-2"))
        self.assertTrue(is_nationwide_admin(user))


class CanonicalCategoryTests(TestCase):
    def test_phase1_taxonomy_is_the_six_canonical_slugs(self):
        self.assertEqual({slug for slug, _ in PHASE1_CATEGORIES}, CANONICAL_SLUGS)
        for slug, label in PHASE1_CATEGORIES:
            Category.objects.create(slug=slug, label=label)
        rows = self.client.get("/api/v1/categories/").json()["results"]
        self.assertEqual({row["slug"] for row in rows}, CANONICAL_SLUGS)
