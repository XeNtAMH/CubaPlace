from django.conf import settings
from django.http import HttpResponse


def robots_txt(request):
    """Reglas de rastreo y ubicación del sitemap público."""

    frontend = settings.FRONTEND_URL.rstrip("/")
    lines = [
        "User-agent: *",
        "Allow: /",
        "Disallow: /admin",
        "Disallow: /vender",
        "Disallow: /login",
        "Disallow: /registro",
        "Disallow: /recuperar-contrasena",
        "Disallow: /restablecer-contrasena",
        "Disallow: /verificar-correo",
        "Disallow: /api/",
        f"Sitemap: {frontend}/sitemap.xml",
    ]
    return HttpResponse("\n".join(lines), content_type="text/plain; charset=utf-8")
