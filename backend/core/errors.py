"""Standard error envelope {code, message, requestId} (TRD section 4).
Never stack traces or credentials."""
from rest_framework.response import Response
from rest_framework.views import exception_handler as drf_handler


def error_response(request, status, code, message):
    return Response(
        {"code": code, "message": message,
         "requestId": getattr(request, "request_id", "")},
        status=status,
    )


def exception_handler(exc, context):
    response = drf_handler(exc, context)
    if response is None:
        return None
    request = context.get("request")
    detail = response.data.get("detail") if isinstance(response.data, dict) else None
    message = str(detail) if detail else "Request could not be processed."
    response.data = {
        "code": getattr(exc, "default_code", "error"),
        "message": message,
        "requestId": getattr(request, "request_id", "") if request else "",
        "errors": response.data if not detail else None,
    }
    return response
