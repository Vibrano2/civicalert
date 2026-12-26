"""cPanel Python app entry point (Passenger).

In cPanel: Setup Python App -> application root = this backend/ directory,
application startup file = passenger_wsgi.py, entry point = application.
Set environment variables in the cPanel UI (see .env.example); keep
PRIVATE_MEDIA_ROOT outside public_html.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

from django.core.wsgi import get_wsgi_application  # noqa: E402

application = get_wsgi_application()
