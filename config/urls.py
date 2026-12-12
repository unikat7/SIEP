from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("django-admin/", admin.site.urls),   # Django's built-in admin (only for creating the first admin user etc.)
    path("api/", include("api.urls")),        # <-- the REST API (JSON)
    path("cms/", include("cms.urls")),        # <-- CMS dashboard (HTML shell, data comes from /api/)
    path("", include("website.urls")),        # <-- public website (HTML shell, data comes from /api/)
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
