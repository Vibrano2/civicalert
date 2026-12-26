from django.utils import timezone
from rest_framework import authentication, exceptions

from .models import AuthToken
from .security import sha256_hex


class TokenAuthentication(authentication.BaseAuthentication):
    """Authorization: Bearer <token>. Hash lookup, expiry + revocation checked."""

    keyword = "Bearer"

    def authenticate(self, request):
        header = authentication.get_authorization_header(request).decode()
        if not header:
            return None
        parts = header.split()
        if len(parts) != 2 or parts[0] != self.keyword:
            raise exceptions.AuthenticationFailed("Invalid Authorization header.")
        token = (AuthToken.objects.select_related("user")
                 .filter(key_hash=sha256_hex(parts[1])).first())
        if token is None or token.revoked_at is not None or token.expires_at <= timezone.now():
            raise exceptions.AuthenticationFailed("Token is invalid, expired or revoked.")
        if not token.user.is_active:
            raise exceptions.AuthenticationFailed("Account is disabled.")
        token.last_used_at = timezone.now()
        token.save(update_fields=["last_used_at"])
        request.auth_token = token
        return token.user, token

    def authenticate_header(self, request):
        return self.keyword
