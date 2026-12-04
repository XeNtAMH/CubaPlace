"""Sitemaps públicos de CubaPlace.

El backend genera el XML, pero las URLs apuntan al dominio del frontend
(``FRONTEND_URL``) para que Google indexe la aplicación real y no la API.
"""

from urllib.parse import urlparse

from django.conf import settings
from django.contrib.sitemaps import Sitemap

from apps.properties.models import Property


class FrontendSitemap(Sitemap):
    """Reescribe las URLs generadas por Django al dominio del frontend."""

    def get_urls(self, page=1, site=None, protocol=None):
        urls = super().get_urls(page=page, site=site, protocol=protocol)
        frontend = settings.FRONTEND_URL.rstrip("/")
        for item in urls:
            parsed = urlparse(item["location"])
            item["location"] = f"{frontend}{parsed.path}"
        return urls


class StaticViewSitemap(FrontendSitemap):
    priority = 0.8
    changefreq = "weekly"

    def items(self):
        return ("/", "/propiedades", "/privacidad", "/eliminar-cuenta")

    def location(self, item):
        return item


class PropertySitemap(FrontendSitemap):
    priority = 0.9
    changefreq = "weekly"

    def items(self):
        return Property.objects.public().order_by("-published_at")

    def lastmod(self, obj):
        return obj.updated_at

    def location(self, obj):
        return f"/propiedades/{obj.slug}"
