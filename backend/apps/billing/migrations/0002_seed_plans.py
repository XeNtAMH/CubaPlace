from decimal import Decimal

from django.db import migrations


PLANS = [
    {
        "slug": "basico",
        "name": "Básico",
        "description": "Para quien vende uno o pocos inmuebles.",
        "price": Decimal("9.00"),
        "max_active_listings": 3,
        "max_images_per_property": 8,
        "features": [
            "3 anuncios publicados",
            "Hasta 8 fotos por anuncio",
            "Contacto directo por WhatsApp",
            "Panel de vendedor",
        ],
        "sort_order": 1,
    },
    {
        "slug": "profesional",
        "name": "Profesional",
        "description": "Para agentes inmobiliarios con cartera activa.",
        "price": Decimal("19.00"),
        "max_active_listings": 10,
        "max_images_per_property": 15,
        "features": [
            "10 anuncios publicados",
            "Hasta 15 fotos por anuncio",
            "Anuncios destacados",
            "Estadísticas de visitas y contactos",
            "Soporte prioritario",
        ],
        "sort_order": 2,
    },
    {
        "slug": "agencia",
        "name": "Agencia",
        "description": "Para agencias y equipos con inventario amplio.",
        "price": Decimal("39.00"),
        "max_active_listings": 0,
        "max_images_per_property": 20,
        "features": [
            "Anuncios ilimitados",
            "Hasta 20 fotos por anuncio",
            "Perfil verificado",
            "Estadísticas avanzadas",
            "Soporte dedicado",
        ],
        "sort_order": 3,
    },
]


def seed_plans(apps, schema_editor):
    Plan = apps.get_model("billing", "Plan")
    for data in PLANS:
        Plan.objects.update_or_create(slug=data["slug"], defaults=data)


def unseed_plans(apps, schema_editor):
    Plan = apps.get_model("billing", "Plan")
    Plan.objects.filter(slug__in=[p["slug"] for p in PLANS]).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("billing", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_plans, unseed_plans),
    ]
