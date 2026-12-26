"""Encrypted backup / restore helpers (launch checklist).

Archive format: a gzipped tar containing manifest.json (SHA-256 of every
payload file), the database payload (database.sqlite3 via the SQLite
backup API, or database.sql from pg_dump) and optionally media/... from
the private media root. The tar is encrypted with
`openssl enc -aes-256-cbc -pbkdf2`; the passphrase comes only from the
BACKUP_PASSPHRASE environment variable and is passed to openssl via
`-pass env:...`, never on argv, never printed, never stored in settings.
"""
import hashlib
import json
import os
import shutil
import sqlite3
import subprocess
import tarfile
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

OPENSSL_ITERATIONS = "200000"
BACKUP_PREFIX = "civicalert-backup-"
BACKUP_SUFFIX = ".tar.gz.enc"


class BackupError(Exception):
    pass


def require_passphrase():
    if not os.environ.get("BACKUP_PASSPHRASE"):
        raise BackupError(
            "BACKUP_PASSPHRASE environment variable is required; "
            "refusing to create or read an unencrypted backup.")


def _sha256_file(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def _openssl(args, infile, outfile):
    cmd = ["openssl", "enc", "-aes-256-cbc", "-pbkdf2",
           "-iter", OPENSSL_ITERATIONS, *args,
           "-pass", "env:BACKUP_PASSPHRASE",
           "-in", str(infile), "-out", str(outfile)]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        # openssl stderr never contains the passphrase; keep it short.
        raise BackupError(
            f"openssl failed ({result.returncode}): {result.stderr.strip()[:200]}")


def _dump_sqlite(source_path, dest_path):
    source = Path(source_path)
    if not source.exists():
        raise BackupError(f"SQLite database file not found: {source}")
    src = sqlite3.connect(f"file:{source}?mode=ro", uri=True)
    try:
        dst = sqlite3.connect(str(dest_path))
        try:
            src.backup(dst)  # consistent copy, WAL-safe
        finally:
            dst.close()
    finally:
        src.close()


def _dump_postgres(dest_path):
    from django.conf import settings

    db = settings.DATABASES["default"]
    env = dict(os.environ)
    if db.get("PASSWORD"):
        env["PGPASSWORD"] = db["PASSWORD"]
    cmd = ["pg_dump", "--no-owner", "--no-privileges",
           "-h", db.get("HOST") or "localhost",
           "-p", str(db.get("PORT") or 5432),
           "-U", db.get("USER") or "",
           "-d", db.get("NAME") or "",
           "-f", str(dest_path)]
    result = subprocess.run(cmd, capture_output=True, text=True, env=env)
    if result.returncode != 0:
        raise BackupError(
            f"pg_dump failed ({result.returncode}): {result.stderr.strip()[:200]}")


def database_kind():
    from django.conf import settings

    engine = settings.DATABASES["default"].get("ENGINE", "")
    return "postgres" if "postgres" in engine else "sqlite"


def create_backup(output_dir, database_file=None, include_media=False,
                  media_root=None, retention_days=None):
    """Create one encrypted backup in output_dir; returns its Path.
    Prunes older civicalert-backup-*.tar.gz.enc files past retention."""
    require_passphrase()
    from django.conf import settings

    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    try:
        output_dir.chmod(0o700)
    except OSError:
        pass
    kind = "sqlite" if database_file else database_kind()
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    final = output_dir / f"{BACKUP_PREFIX}{stamp}{BACKUP_SUFFIX}"

    with tempfile.TemporaryDirectory(prefix="civicalert-backup-") as tmp:
        staging = Path(tmp)
        payload_files = []  # (archive name, staged path)
        if kind == "postgres":
            db_name = "database.sql"
            _dump_postgres(staging / db_name)
        else:
            db_name = "database.sqlite3"
            source = database_file or settings.DATABASES["default"]["NAME"]
            _dump_sqlite(source, staging / db_name)
        payload_files.append((db_name, staging / db_name))

        media_files = []
        if include_media:
            root = Path(media_root or settings.PRIVATE_MEDIA_ROOT)
            if root.exists():
                for path in sorted(p for p in root.rglob("*") if p.is_file()):
                    media_files.append((f"media/{path.relative_to(root).as_posix()}", path))
        payload_files.extend(media_files)

        manifest = {
            "format": 1,
            "createdAt": datetime.now(timezone.utc).isoformat(),
            "database": {"kind": kind, "file": db_name},
            "mediaIncluded": bool(include_media),
            "files": [
                {"path": name, "sha256": _sha256_file(path),
                 "sizeBytes": Path(path).stat().st_size}
                for name, path in payload_files
            ],
        }
        manifest_path = staging / "manifest.json"
        manifest_path.write_text(json.dumps(manifest, indent=2, sort_keys=True))

        tar_path = staging / "backup.tar.gz"
        with tarfile.open(tar_path, "w:gz") as tar:
            tar.add(manifest_path, arcname="manifest.json")
            for name, path in payload_files:
                tar.add(path, arcname=name)
        _openssl([], tar_path, final)
    try:
        final.chmod(0o600)
    except OSError:
        pass

    if retention_days is None:
        retention_days = getattr(settings, "BACKUP_RETENTION_DAYS", 30)
    if retention_days and int(retention_days) > 0:
        cutoff = datetime.now(timezone.utc) - timedelta(days=int(retention_days))
        for old in output_dir.glob(f"{BACKUP_PREFIX}*{BACKUP_SUFFIX}"):
            if old == final:
                continue
            modified = datetime.fromtimestamp(old.stat().st_mtime, tz=timezone.utc)
            if modified < cutoff:
                old.unlink()
    return final


def _safe_extract(tar, dest):
    dest = Path(dest).resolve()
    for member in tar.getmembers():
        target = (dest / member.name).resolve()
        if dest != target and dest not in target.parents:
            raise BackupError(f"Unsafe path in backup archive: {member.name}")
        if member.issym() or member.islnk():
            raise BackupError(f"Link entries are not allowed in backups: {member.name}")
    tar.extractall(dest)  # members validated above


def restore_backup(backup_path, force=False, target_db=None,
                   media_root=None, restore_media=False):
    """Decrypt, verify the SHA-256 manifest, then restore. Refuses to
    overwrite an existing database (or media file) without force.
    Returns the manifest dict."""
    require_passphrase()
    from django.conf import settings

    backup_path = Path(backup_path)
    if not backup_path.exists():
        raise BackupError(f"Backup file not found: {backup_path}")

    with tempfile.TemporaryDirectory(prefix="civicalert-restore-") as tmp:
        staging = Path(tmp)
        tar_path = staging / "backup.tar.gz"
        _openssl(["-d"], backup_path, tar_path)
        extract_dir = staging / "extracted"
        extract_dir.mkdir()
        try:
            with tarfile.open(tar_path, "r:gz") as tar:
                _safe_extract(tar, extract_dir)
        except tarfile.TarError as exc:
            raise BackupError(f"Backup archive is unreadable: {exc}") from exc

        manifest_path = extract_dir / "manifest.json"
        if not manifest_path.exists():
            raise BackupError("Backup has no manifest.json; refusing to restore.")
        manifest = json.loads(manifest_path.read_text())
        for entry in manifest.get("files", []):
            staged = extract_dir / entry["path"]
            if not staged.exists():
                raise BackupError(f"Manifest file missing from backup: {entry['path']}")
            if _sha256_file(staged) != entry.get("sha256"):
                raise BackupError(
                    f"SHA-256 mismatch for {entry['path']}; backup is corrupt "
                    "or tampered, refusing to restore.")

        kind = (manifest.get("database") or {}).get("kind", "sqlite")
        db_file = (manifest.get("database") or {}).get("file", "database.sqlite3")
        staged_db = extract_dir / db_file
        if kind == "postgres":
            if not force:
                raise BackupError(
                    "Restoring Postgres overwrites the configured database; "
                    "re-run with --force to confirm.")
            _restore_postgres(staged_db)
        else:
            target = Path(target_db or settings.DATABASES["default"]["NAME"])
            if target.exists() and not force:
                raise BackupError(
                    f"{target} already exists; refusing to overwrite without --force.")
            target.parent.mkdir(parents=True, exist_ok=True)
            tmp_target = target.with_suffix(target.suffix + ".restore-tmp")
            shutil.copyfile(staged_db, tmp_target)
            os.replace(tmp_target, target)
            try:
                target.chmod(0o600)
            except OSError:
                pass

        if restore_media or media_root:
            root = Path(media_root or settings.PRIVATE_MEDIA_ROOT)
            for entry in manifest.get("files", []):
                if not entry["path"].startswith("media/"):
                    continue
                relative = entry["path"][len("media/"):]
                destination = root / relative
                if destination.exists() and not force:
                    raise BackupError(
                        f"Media file {relative} already exists; refusing to "
                        "overwrite without --force.")
                destination.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(extract_dir / entry["path"], destination)
        return manifest


def _restore_postgres(sql_path):
    from django.conf import settings

    db = settings.DATABASES["default"]
    env = dict(os.environ)
    if db.get("PASSWORD"):
        env["PGPASSWORD"] = db["PASSWORD"]
    cmd = ["psql", "-v", "ON_ERROR_STOP=1",
           "-h", db.get("HOST") or "localhost",
           "-p", str(db.get("PORT") or 5432),
           "-U", db.get("USER") or "",
           "-d", db.get("NAME") or "",
           "-f", str(sql_path)]
    result = subprocess.run(cmd, capture_output=True, text=True, env=env)
    if result.returncode != 0:
        raise BackupError(
            f"psql restore failed ({result.returncode}): {result.stderr.strip()[:200]}")
