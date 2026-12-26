"""NIPOST postcode adapter interface (slice 7), fail-closed.

Official NIPOST access is gated: without NIPOST_API_KEY and the
owner-configured documented NIPOST_LOOKUP_URL, every lookup raises
NipostUnavailable and the API returns 503. A postcode is only ever reported
"verified" when the configured provider itself returns that status.
"""
import json
import urllib.request

from django.conf import settings


class NipostUnavailable(Exception):
    pass


ALLOWED_STATUSES = {"verified", "not_found", "unavailable", "unverified"}


class NipostAdapter:
    def lookup(self, postcode):
        if not settings.NIPOST_CONFIGURED:
            raise NipostUnavailable(
                "Postcode verification is planned but not configured. "
                "The postcode is stored unverified.")
        request = urllib.request.Request(
            settings.NIPOST_LOOKUP_URL,
            data=json.dumps({"postcode": postcode}).encode(),
            headers={"Content-Type": "application/json",
                     "Authorization": f"Bearer {settings.NIPOST_API_KEY}"},
            method="POST")
        try:
            with urllib.request.urlopen(request, timeout=10) as response:
                payload = json.loads(response.read().decode() or "{}")
        except Exception as exc:
            raise NipostUnavailable("Postcode provider is unavailable right now.") from exc
        status = str(payload.get("verificationStatus") or payload.get("status") or "unavailable")
        if status not in ALLOWED_STATUSES:
            status = "unavailable"
        return {
            "input": postcode,
            "normalizedCode": payload.get("normalizedCode"),
            "verificationStatus": status,
            "locationDescription": payload.get("locationDescription"),
            "provider": "nipost",
        }


adapter = NipostAdapter()
