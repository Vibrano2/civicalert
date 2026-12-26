"""Evidence upload pipeline: magic-byte sniffing, size cap, Pillow
re-encode that strips EXIF/metadata. Originals are never retained; the
stripped file is written under PRIVATE_MEDIA_ROOT (outside the web root)
and served only via authorized or signed-token download.
"""
import hashlib
import io
import uuid
from pathlib import Path

from django.conf import settings
from PIL import Image

Image.MAX_IMAGE_PIXELS = 40_000_000  # decompression-bomb guard

MAGIC = [
    (b"\xff\xd8\xff", "image/jpeg", "JPEG"),
    (b"\x89PNG\r\n\x1a\n", "image/png", "PNG"),
    (b"RIFF", "image/webp", "WEBP"),  # + b"WEBP" at offset 8, checked below
]


class MediaValidationError(ValueError):
    pass


def sniff(data: bytes):
    for magic, content_type, fmt in MAGIC:
        if data.startswith(magic):
            if fmt == "WEBP" and data[8:12] != b"WEBP":
                continue
            return content_type, fmt
    return None, None


def process_and_store(upload) -> dict:
    """Validate + strip + store one uploaded file. Returns ReportMedia fields."""
    data = upload.read()
    if len(data) == 0:
        raise MediaValidationError("Empty file.")
    if len(data) > settings.MAX_UPLOAD_BYTES:
        raise MediaValidationError(
            f"File exceeds the {settings.MAX_UPLOAD_BYTES // (1024 * 1024)} MB limit.")
    content_type, fmt = sniff(data)
    if fmt is None:
        raise MediaValidationError("Unsupported file type. Upload a JPEG, PNG or WebP image.")
    try:
        image = Image.open(io.BytesIO(data))
        image.verify()
        image = Image.open(io.BytesIO(data))  # verify() exhausts the image
        if image.format != fmt:
            raise MediaValidationError("File content does not match its image type.")
        image.load()
    except MediaValidationError:
        raise
    except Exception:
        raise MediaValidationError("File is not a valid image.")

    # Re-encode from pixels only: EXIF/GPS/camera metadata cannot survive.
    if image.mode in ("RGBA", "LA", "P"):
        image = image.convert("RGBA")
        out_format, out_type, ext = "PNG", "image/png", "png"
    else:
        image = image.convert("RGB")
        out_format, out_type, ext = "JPEG", "image/jpeg", "jpg"
    image.thumbnail((4096, 4096))
    buffer = io.BytesIO()
    image.save(buffer, format=out_format, quality=88)  # no exif= argument, ever
    cleaned = buffer.getvalue()

    relative = f"{uuid.uuid4().hex[:2]}/{uuid.uuid4().hex}.{ext}"
    destination = Path(settings.PRIVATE_MEDIA_ROOT) / relative
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(cleaned)
    return {
        "private_path": relative,
        "content_type": out_type,
        "size_bytes": len(cleaned),
        "sha256": hashlib.sha256(cleaned).hexdigest(),
    }
