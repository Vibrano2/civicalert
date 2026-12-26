"""Restore an encrypted backup created by backup_data.

Usage:
    BACKUP_PASSPHRASE=... python manage.py restore_data <backup.tar.gz.enc> --force

Decrypts, verifies every SHA-256 in the manifest, then restores. Refuses
to overwrite an existing database/media file without --force. Use
--target-db to restore SQLite to a scratch path first (recommended test).
Stop the app before restoring over the live database.
"""
from django.core.management.base import BaseCommand, CommandError

from core.backup import BackupError, restore_backup


class Command(BaseCommand):
    help = "Restore an encrypted backup (requires BACKUP_PASSPHRASE env)."

    def add_arguments(self, parser):
        parser.add_argument("backup_file")
        parser.add_argument("--force", action="store_true",
                            help="Allow overwriting the existing database/media.")
        parser.add_argument("--target-db", default=None,
                            help="Restore SQLite to this path instead of the configured DB.")
        parser.add_argument("--restore-media", action="store_true",
                            help="Also restore archived private media files.")
        parser.add_argument("--media-root", default=None,
                            help="Media restore root (implies --restore-media).")

    def handle(self, *args, **options):
        try:
            manifest = restore_backup(
                options["backup_file"],
                force=options["force"],
                target_db=options["target_db"],
                media_root=options["media_root"],
                restore_media=options["restore_media"],
            )
        except BackupError as exc:
            raise CommandError(str(exc)) from exc
        self.stdout.write(
            f"Restore complete: database kind={manifest['database']['kind']}, "
            f"backup created {manifest.get('createdAt', 'unknown')}, "
            f"{len(manifest.get('files', []))} file(s) verified by SHA-256.")
