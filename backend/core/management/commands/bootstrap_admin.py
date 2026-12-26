"""Create/grant the first nationwide admin (server-shell only).

Usage:
    python manage.py bootstrap_admin --email owner@example.ng

If the account does not exist it is created with a password prompted
interactively (never accepted as a CLI argument, so it cannot land in
shell history). If it exists, its password is left untouched and it is
granted a nationwide `admin` RoleAssignment. Idempotent; audit-logged.
Shell access to the server is the authority for this grant, which is
why no API endpoint can do it. The admin still must enrol TOTP before
staff endpoints accept them when REQUIRE_STAFF_2FA=1 (default).
"""
import getpass

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from core.models import Role, RoleAssignment
from core.services import audit

User = get_user_model()


class Command(BaseCommand):
    help = "Create (if needed) and grant nationwide admin to --email."

    def add_arguments(self, parser):
        parser.add_argument("--email", required=True)
        parser.add_argument("--display-name", default="")

    @transaction.atomic
    def handle(self, *args, **options):
        email = options["email"].strip().lower()
        if "@" not in email:
            raise CommandError("A valid --email is required.")
        user = User.objects.filter(email=email).first()
        created = False
        if user is None:
            password = getpass.getpass("Password for new admin: ")
            if password != getpass.getpass("Confirm password: "):
                raise CommandError("Passwords do not match; nothing created.")
            try:
                validate_password(password)
            except ValidationError as exc:
                raise CommandError(" ".join(exc.messages))
            user = User.objects.create_user(
                username=email, email=email, password=password,
                display_name=options["display_name"][:120],
            )
            RoleAssignment.objects.create(user=user, role=Role.REPORTER)
            created = True
        assignment, granted = RoleAssignment.objects.get_or_create(
            user=user, role=Role.ADMIN, scope_state="", scope_lga="",
            defaults={"is_active": True},
        )
        if not assignment.is_active:
            assignment.is_active = True
            assignment.revoked_at = None
            assignment.save(update_fields=["is_active", "revoked_at"])
            granted = True
        audit(None, "admin.bootstrap", "user", user.id,
              {"email": email, "created": created, "granted": granted})
        self.stdout.write(
            f"{'Created' if created else 'Existing'} account {email}: "
            f"nationwide admin {'granted' if granted else 'already active'}. "
            "Next: sign in and enrol TOTP (staff endpoints require it)."
        )
