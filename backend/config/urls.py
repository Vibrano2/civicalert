from django.urls import include, path

from core.views import health

urlpatterns = [
    path("health/", health),
    path("api/v1/", include("core.urls")),
]
