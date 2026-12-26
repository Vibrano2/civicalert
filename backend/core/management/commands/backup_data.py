"""Create an encrypted backup (database + optional private media).

Usage:
    BACKUP_PASSPHRASE=... python manage.py backup_data [--include-media]

Refuses to run without BACKUP_PASSPHRASE in the environment. SQLite is
copied with the SQLite backup API; Postgres (DATABASE_URL) uses pg_dump.
Output: BACKUP_DIR/civicalert-backup-<UTC>.tar.gz.enc (AES-256-CBC,
PBKDF2, SHA-256 manifest inside), pruned past BACKUP_RETENTION_DAYS.
Store the passphrase and the backup file in different places.
"""
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from core.backup import BackupError, create_backup


class Command(BaseCommand):
    help = "Create an encrypted backup (requires BACKUP_PASSPHRASE env)."

    def add_arguments(self, parser):
        parser.add_argument("--output-dir", default=None,
                            help="Default: BACKUP_DIR setting/env.")
        parser.add_argument("--include-media", action="store_true",
                            help="Also archive PRIVATE_MEDIA_ROOT files.")
        parser.add_argument("--media-root", default=None,
                            help="Override the private media root to archive.")
        parser.add_argument("--database-file", default=None,
                            help="SQLite file to back up (default: configured DB).")
        parser.add_argument("--retention-days", type=int, default=None,
                            help="Default: BACKUP_RETENTION_DAYS (30). 0 disables pruning.")

    def handle(self, *args, **options):
        try:
            path = create_backup(
                output_dir=options["output_dir"] or settings.BACKUP_DIR,
                database_file=options["database_file"],
                include_media=options["include_media"],
                media_root=options["media_root"],
                retention_days=options["retention_days"],
            )
        except BackupError as exc:
            raise CommandError(str(exc)) from exc
        self.stdout.write(
            f"Encrypted backup written: {path} ({path.stat().st_size} bytes). "
            "Keep BACKUP_PASSPHRASE separate from this file.")
