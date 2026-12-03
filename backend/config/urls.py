from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.contrib.sitemaps.views import sitemap
from django.http import JsonResponse
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from apps.common.sitemaps import PropertySitemap, StaticViewSitemap
from apps.common.views import robots_txt

admin.site.site_header = "CubaPlace · Administración"
admin.site.site_title = "CubaPlace"
admin.site.index_title = "Panel del propietario del SaaS"

sitemaps = {
    "static": StaticViewSitemap,
    "properties": PropertySitemap,
}


def health(request):
    return JsonResponse({"status": "ok", "service": "cubaplace-api"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health, name="health"),
    path("robots.txt", robots_txt, name="robots-txt"),
    path(
        "sitemap.xml",
        sitemap,
        {"sitemaps": sitemaps},
        name="django.contrib.sitemaps.views.sitemap",
    ),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="swagger-ui",
    ),
    path("api/", include("apps.accounts.urls")),
    path("api/", include("apps.billing.urls")),
    path("api/", include("apps.properties.urls")),
    path("api/", include("apps.leads.urls")),
    path("api/", include("apps.administration.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
