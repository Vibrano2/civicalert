"""Seed Phase 1 categories and clearly-labelled demo reports.

Demo reports carry is_demo=True, generic (non-agency) provenance, and are
excluded from public lists/counts unless ?includeDemo=1. Idempotent.
Usage: python manage.py seed_demo [--categories-only]
"""
from django.core.management.base import BaseCommand

from core.models import PHASE1_CATEGORIES, Category, Report, Visibility
from core.services import create_report, set_visibility

DEMO_REPORTS = [
    ("blocked-drainage", "Demo: blocked drain after rain (illustrative)",
     "Demo data. Illustrative blocked-drainage report used to show the "
     "moderated public timeline. Not a real incident.",
     6.5244, 3.3792, "Lagos", "Lagos Mainland"),
    ("illegal-dumping", "Demo: illegal dumping example (illustrative)",
     "Demo data. Illustrative illegal-dumping report. Not a real incident "
     "and not sent to any agency.",
     9.0765, 7.3986, "Federal Capital Territory", "Abuja Municipal"),
]


class Command(BaseCommand):
    help = "Seed Phase 1 categories and labelled demo reports (is_demo=True)."

    def add_arguments(self, parser):
        parser.add_argument("--categories-only", action="store_true")

    def handle(self, *args, **options):
        for slug, label in PHASE1_CATEGORIES:
            Category.objects.update_or_create(
                slug=slug, defaults={"label": label, "phase": 1, "active": True})
        self.stdout.write(f"Categories ready: {Category.objects.filter(phase=1, active=True).count()}")
        if options["categories_only"]:
            return
        created = 0
        for slug, title, description, lat, lng, state, lga in DEMO_REPORTS:
            if Report.objects.filter(is_demo=True, title=title).exists():
                continue
            report, _secret = create_report(
                category=Category.objects.get(slug=slug), description=description,
                lat=lat, lng=lng, state=state, title=title, lga=lga,
                hide_public_name=True, is_demo=True)
            set_visibility(report, visibility=Visibility.APPROVED, actor=None,
                           actor_label="CivicAlert demo seed",
                           source_type="system", reason="Labelled demo data")
            created += 1
        self.stdout.write(f"Demo reports created: {created} "
                          f"(total demo: {Report.objects.filter(is_demo=True).count()})")
