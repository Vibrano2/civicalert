"""cPanel Python app entry point (Passenger).

In cPanel: Setup Python App -> application root = this backend/ directory,
application startup file = passenger_wsgi.py, entry point = application.
Set environment variables in the cPanel UI (see .env.example); keep
PRIVATE_MEDIA_ROOT outside public_html.

Selector-recursion fix (learned on the preview deploy): the cPanel
python-selector generates its own loader that imports this file. This file
must therefore build the Django WSGI application DIRECTLY. Never import
passenger_wsgi itself and never call the selector's self-loader from here,
or the loader recurses into itself and the app fails to boot.
"""
import glob
import os
import sys

APP_ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, APP_ROOT)


def _add_venv_site_packages():
    """Defensively add the app virtualenv's site-packages to sys.path.

    Passenger normally runs the venv interpreter already; this covers the
    case where it does not. Discovery order: $VIRTUAL_ENV, then the cPanel
    layout ~/virtualenv/<app>/<python-version>/lib/python*/site-packages.
    Any failure is ignored - a wrong guess must never break boot."""
    candidates = []
    virtual_env = os.environ.get("VIRTUAL_ENV", "")
    if virtual_env:
        candidates += glob.glob(
            os.path.join(virtual_env, "lib", "python*", "site-packages"))
    app_name = os.path.basename(APP_ROOT)
    candidates += glob.glob(os.path.join(
        os.path.expanduser("~"), "virtualenv", app_name, "*",
        "lib", "python*", "site-packages"))
    for path in candidates:
        try:
            if os.path.isdir(path) and path not in sys.path:
                sys.path.append(path)
        except Exception:
            continue


_add_venv_site_packages()
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

from django.core.wsgi import get_wsgi_application  # noqa: E402

application = get_wsgi_application()
