import uuid

from django.conf import settings


class RequestIdAndCorsMiddleware:
    """X-Request-Id on every response; strict allow-list CORS (no wildcard)."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.request_id = request.headers.get("X-Request-Id") or uuid.uuid4().hex
        if request.method == "OPTIONS" and request.headers.get("Origin"):
            from django.http import HttpResponse

            response = HttpResponse(status=204)
        else:
            response = self.get_response(request)
        origin = request.headers.get("Origin", "")
        if origin and origin in settings.CORS_ALLOWED_ORIGINS:
            response["Access-Control-Allow-Origin"] = origin
            response["Access-Control-Allow-Headers"] = "Authorization, Content-Type, Idempotency-Key, X-Tracking-Secret"
            response["Access-Control-Allow-Methods"] = "GET, POST, DELETE, OPTIONS"
            response["Vary"] = "Origin"
        # API responses are JSON/media downloads, never HTML to embed, and
        # must never be indexed (report ids/contacts stay out of search).
        if request.path.startswith("/api/"):
            response.setdefault("X-Robots-Tag", "noindex, nofollow")
        response.setdefault("Content-Security-Policy",
                            "default-src 'none'; frame-ancestors 'none'; base-uri 'none'")
        response.setdefault("X-Content-Type-Options", "nosniff")
        response.setdefault("Referrer-Policy", "same-origin")
        response.setdefault("Permissions-Policy",
                            "camera=(), microphone=(), geolocation=()")
        response["X-Request-Id"] = request.request_id
        return response
