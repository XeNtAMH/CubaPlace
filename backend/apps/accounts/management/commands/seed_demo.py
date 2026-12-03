"""Datos de demostración para CubaPlace.

Uso:
    python manage.py seed_demo

Crea un administrador, cuatro vendedores con distintos estados de suscripción
y una docena de anuncios con portadas y galerías generadas localmente.
"""

from datetime import timedelta
from decimal import Decimal
from io import BytesIO
import os
import random
import secrets

from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from PIL import Image, ImageDraw

from apps.billing.models import Plan, Subscription
from apps.leads.models import Lead
from apps.properties.models import Property, PropertyImage

User = get_user_model()

DEMO_SELLERS = [
    "maria@cubaplace.app",
    "carlos@cubaplace.app",
    "lucia@cubaplace.app",
    "agencia@cubaplace.app",
]
DEMO_PASSWORD = os.environ.get("DEMO_SELLER_PASSWORD") or secrets.token_urlsafe(12)
ADMIN_EMAIL = "admin@cubaplace.app"
ADMIN_PASSWORD = os.environ.get("DEMO_ADMIN_PASSWORD") or secrets.token_urlsafe(12)

PALETTES = [
    ((247, 226, 194), (196, 122, 82), (70, 96, 88)),
    ((208, 227, 232), (120, 160, 165), (55, 88, 78)),
    ((246, 214, 189), (217, 145, 107), (86, 74, 62)),
    ((223, 233, 214), (150, 175, 145), (63, 92, 82)),
    ((242, 224, 213), (188, 145, 132), (72, 79, 90)),
    ((226, 232, 241), (139, 156, 181), (57, 72, 88)),
]


def make_house_image(seed: int, variant: int = 0) -> ContentFile:
    """Genera una portada ilustrada determinista (sin depender de internet)."""
    rnd = random.Random(seed * 31 + variant)
    width, height = 1280, 853
    sky_top, sky_bottom, ground = PALETTES[seed % len(PALETTES)]

    image = Image.new("RGB", (width, height))
    draw = ImageDraw.Draw(image)

    for y in range(height):
        ratio = y / height
        color = tuple(
            int(sky_top[i] + (sky_bottom[i] - sky_top[i]) * ratio) for i in range(3)
        )
        draw.line([(0, y), (width, y)], fill=color)

    sun_x = rnd.randint(int(width * 0.62), int(width * 0.86))
    sun_y = rnd.randint(int(height * 0.14), int(height * 0.3))
    sun_r = rnd.randint(55, 90)
    draw.ellipse(
        [sun_x - sun_r, sun_y - sun_r, sun_x + sun_r, sun_y + sun_r],
        fill=(255, 241, 205),
    )

    horizon = int(height * 0.66)
    draw.rectangle([0, horizon, width, height], fill=ground)

    house_w = rnd.randint(int(width * 0.36), int(width * 0.52))
    house_h = rnd.randint(int(height * 0.22), int(height * 0.3))
    x1 = rnd.randint(int(width * 0.16), int(width * 0.34))
    y2 = horizon + rnd.randint(10, 45)
    y1 = y2 - house_h
    x2 = x1 + house_w

    wall = (244, 239, 227)
    draw.rectangle([x1, y1, x2, y2], fill=wall)
    roof_overhang = 34
    draw.polygon(
        [
            (x1 - roof_overhang, y1),
            ((x1 + x2) // 2, y1 - rnd.randint(90, 140)),
            (x2 + roof_overhang, y1),
        ],
        fill=(150, 78, 58),
    )

    door_w = int(house_w * 0.16)
    door_h = int(house_h * 0.42)
    door_x = x1 + int(house_w * 0.5) - door_w // 2
    draw.rectangle(
        [door_x, y2 - door_h, door_x + door_w, y2], fill=(92, 64, 48)
    )
    window_size = int(house_h * 0.2)
    for wx in (x1 + int(house_w * 0.16), x2 - int(house_w * 0.16) - window_size):
        wy = y1 + int(house_h * 0.28)
        draw.rectangle(
            [wx, wy, wx + window_size, wy + window_size],
            fill=(255, 224, 160),
            outline=(92, 64, 48),
            width=4,
        )

    trunk_x = x2 + rnd.randint(40, 130)
    draw.line([(trunk_x, horizon), (trunk_x + 14, horizon - 110)], fill=(94, 72, 50), width=12)
    for angle in range(-3, 4):
        draw.line(
            [
                (trunk_x + 10, horizon - 100),
                (trunk_x + 10 + angle * 34, horizon - 150 - abs(angle) * 6),
            ],
            fill=(58, 104, 72),
            width=8,
        )

    draw.rectangle([0, height - 26, width, height], fill=(38, 48, 44))

    buffer = BytesIO()
    image.save(buffer, format="JPEG", quality=86, optimize=True)
    buffer.seek(0)
    return ContentFile(buffer.read(), name=f"demo-{seed}-{variant}.jpg")


PROPERTIES = [
    {
        "title": "Villa moderna con piscina en Miramar",
        "owner": "maria@cubaplace.app",
        "property_type": "house",
        "price": "285000.00",
        "bedrooms": 4,
        "bathrooms": "3.5",
        "area_m2": 320,
        "land_m2": 600,
        "parking_spaces": 2,
        "address": "Calle 18 entre 5ta y 7ma",
        "neighborhood": "Miramar",
        "city": "La Habana",
        "province": "La Habana",
        "lat": "23.116700",
        "lng": "-82.416700",
        "featured": True,
        "views": 412,
        "amenities": ["Piscina", "Garaje", "Terraza", "Aire acondicionado", "Jardín"],
        "description": (
            "Villa de dos plantas totalmente renovada en una de las zonas más "
            "tranquilas de Miramar. Amplia sala con doble altura, cocina moderna, "
            "piscina privada y jardín tropical. Ideal para familia o inversión "
            "turística. Documentación en regla."
        ),
    },
    {
        "title": "Apartamento luminoso frente al Malecón",
        "owner": "maria@cubaplace.app",
        "property_type": "apartment",
        "price": "95000.00",
        "bedrooms": 2,
        "bathrooms": "1.0",
        "area_m2": 85,
        "parking_spaces": 0,
        "address": "Malecón #1205, entre 12 y 14",
        "neighborhood": "Vedado",
        "city": "La Habana",
        "province": "La Habana",
        "lat": "23.136700",
        "lng": "-82.383300",
        "featured": False,
        "views": 238,
        "amenities": ["Vista al mar", "Balcón", "Amueblado", "Aire acondicionado"],
        "description": (
            "Apartamento en tercer piso con vista directa al mar. Dos habitaciones "
            "amplias, sala-comedor, cocina remodelada y balcón. Edificio con "
            "suministro de agua estable y excelente transporte."
        ),
    },
    {
        "title": "Casa colonial restaurada en Trinidad",
        "owner": "maria@cubaplace.app",
        "property_type": "house",
        "price": "180000.00",
        "bedrooms": 3,
        "bathrooms": "2.0",
        "area_m2": 210,
        "land_m2": 280,
        "parking_spaces": 1,
        "year_built": 1890,
        "address": "Calle Real #45",
        "neighborhood": "Centro histórico",
        "city": "Trinidad",
        "province": "Sancti Spíritus",
        "lat": "21.801000",
        "lng": "-79.984000",
        "featured": True,
        "views": 356,
        "amenities": ["Patio interior", "Techos altos", "Muebles de época", "Wi-Fi"],
        "description": (
            "Joyas del siglo XIX a pocos metros de la Plaza Mayor. Conserva pisos "
            "originales, columnas y patio central. Restaurada con permisos y lista "
            "para operar como casa de renta."
        ),
    },
    {
        "title": "Penthouse con terraza en Vedado",
        "owner": "carlos@cubaplace.app",
        "property_type": "apartment",
        "price": "150000.00",
        "bedrooms": 3,
        "bathrooms": "2.0",
        "area_m2": 140,
        "parking_spaces": 1,
        "address": "Calle 23 #607, apto 12",
        "neighborhood": "Vedado",
        "city": "La Habana",
        "province": "La Habana",
        "lat": "23.134500",
        "lng": "-82.386500",
        "featured": False,
        "views": 189,
        "amenities": ["Terraza privada", "Ascensor", "Vista a la ciudad"],
        "description": (
            "Penthouse en edificio con ascensor, a pasos de la Rampa. Terraza de "
            "40 m² con vista abierta, tres habitaciones y cuarto de servicio."
        ),
    },
    {
        "title": "Casa de playa en Varadero",
        "owner": "carlos@cubaplace.app",
        "property_type": "house",
        "price": "320000.00",
        "bedrooms": 5,
        "bathrooms": "4.0",
        "area_m2": 380,
        "land_m2": 700,
        "parking_spaces": 2,
        "address": "Avenida 1ra #2806",
        "neighborhood": "Playa",
        "city": "Varadero",
        "province": "Matanzas",
        "lat": "23.156000",
        "lng": "-81.251000",
        "featured": True,
        "views": 501,
        "amenities": ["A 100 m de la playa", "Piscina", "Terraza", "Garaje", "Amueblado"],
        "description": (
            "Propiedad vacacional a una cuadra de la playa. Cinco habitaciones con "
            "baño, piscina, parrillada y área de descanso. Excelente historial de "
            "renta turística."
        ),
    },
    {
        "title": "Apartamento económico en Santiago",
        "owner": "lucia@cubaplace.app",
        "property_type": "apartment",
        "price": "35000.00",
        "bedrooms": 2,
        "bathrooms": "1.0",
        "area_m2": 70,
        "parking_spaces": 0,
        "address": "Avenida Garzón #310",
        "neighborhood": "Vista Alegre",
        "city": "Santiago de Cuba",
        "province": "Santiago de Cuba",
        "lat": "20.024700",
        "lng": "-75.821900",
        "featured": False,
        "views": 143,
        "amenities": ["Balcón", "Cocina equipada"],
        "description": (
            "Apartamento funcional en segundo piso, cerca de comercios y transporte. "
            "Ideal como primera vivienda o para estudiantes."
        ),
    },
    {
        "title": "Casa con patio en Centro Habana",
        "owner": "lucia@cubaplace.app",
        "property_type": "house",
        "price": "60000.00",
        "bedrooms": 3,
        "bathrooms": "1.0",
        "area_m2": 120,
        "land_m2": 150,
        "address": "Calle San Rafael #815",
        "neighborhood": "Centro Habana",
        "city": "La Habana",
        "province": "La Habana",
        "lat": "23.135000",
        "lng": "-82.366000",
        "featured": False,
        "views": 167,
        "amenities": ["Patio", "Balcón", "Cerca del transporte"],
        "description": (
            "Casa de una planta con patio interior y azotea. Requiere remodelación "
            "ligera. Zona con alta demanda de alquiler."
        ),
    },
    {
        "title": "Finca con vista a Viñales",
        "owner": "agencia@cubaplace.app",
        "property_type": "house",
        "price": "120000.00",
        "bedrooms": 4,
        "bathrooms": "2.0",
        "area_m2": 250,
        "land_m2": 5000,
        "parking_spaces": 2,
        "address": "Carretera a Viñales km 3",
        "neighborhood": "Valle",
        "city": "Viñales",
        "province": "Pinar del Río",
        "lat": "22.618000",
        "lng": "-83.706000",
        "featured": True,
        "views": 289,
        "amenities": ["5 000 m² de terreno", "Vista a mogotes", "Pozo de agua", "Cultivos"],
        "description": (
            "Finca productiva con vivienda de cuatro habitaciones y vistas "
            "privilegiadas al valle. Incluye frutales, pozo y espacio para "
            "agroturismo."
        ),
    },
    {
        "title": "Local comercial en Holguín",
        "owner": "agencia@cubaplace.app",
        "property_type": "commercial",
        "price": "80000.00",
        "bedrooms": 0,
        "bathrooms": "1.0",
        "area_m2": 100,
        "address": "Calle Maceo #122",
        "neighborhood": "Centro",
        "city": "Holguín",
        "province": "Holguín",
        "lat": "20.887200",
        "lng": "-76.263100",
        "featured": False,
        "views": 98,
        "amenities": ["Escaparate", "Baño", "Almacén"],
        "description": (
            "Local a pie de calle en zona comercial con alto flujo peatonal. "
            "Espacio diáfano, baño y pequeño almacén. Listo para operar."
        ),
    },
    {
        "title": "Solar en reparto residencial, Santiago",
        "owner": "agencia@cubaplace.app",
        "property_type": "land",
        "price": "25000.00",
        "bedrooms": 0,
        "bathrooms": "0.0",
        "area_m2": 400,
        "land_m2": 400,
        "address": "Reparto Terrazas",
        "neighborhood": "Terrazas",
        "city": "Santiago de Cuba",
        "province": "Santiago de Cuba",
        "lat": "20.030000",
        "lng": "-75.830000",
        "featured": False,
        "views": 76,
        "amenities": ["Terreno plano", "Servicios en la calle"],
        "description": (
            "Solar de 400 m² en reparto consolidado, con servicios de agua y "
            "electricidad en la vía. Documentos listos para trámite."
        ),
    },
    {
        "title": "Casa moderna en Nuevo Vedado",
        "owner": "maria@cubaplace.app",
        "property_type": "house",
        "price": "210000.00",
        "bedrooms": 4,
        "bathrooms": "3.0",
        "area_m2": 280,
        "land_m2": 350,
        "parking_spaces": 2,
        "address": "Calle 26 #415",
        "neighborhood": "Nuevo Vedado",
        "city": "La Habana",
        "province": "La Habana",
        "lat": "23.120000",
        "lng": "-82.400000",
        "featured": False,
        "views": 221,
        "amenities": ["Garaje doble", "Terraza", "Cocina moderna", "Aire acondicionado"],
        "description": (
            "Casa de construcción reciente con acabados de primera. Cuatro "
            "habitaciones, tres baños, garaje doble y terraza en azotea."
        ),
    },
    {
        "title": "Apartamento en alquiler en Miramar",
        "owner": "carlos@cubaplace.app",
        "property_type": "apartment",
        "listing_type": "rent",
        "price": "800.00",
        "bedrooms": 2,
        "bathrooms": "1.0",
        "area_m2": 90,
        "parking_spaces": 1,
        "address": "Calle 7ma #2204",
        "neighborhood": "Miramar",
        "city": "La Habana",
        "province": "La Habana",
        "lat": "23.114000",
        "lng": "-82.420000",
        "featured": False,
        "views": 134,
        "amenities": ["Amueblado", "Aire acondicionado", "Parqueo"],
        "description": (
            "Alquiler mensual de apartamento amueblado en Miramar. Incluye agua, "
            "internet y parqueo. Disponible de inmediato."
        ),
    },
]


class Command(BaseCommand):
    help = "Crea datos de demostración para CubaPlace."

    def add_arguments(self, parser):
        parser.add_argument(
            "--keep",
            action="store_true",
            help="No borra los vendedores de demostración existentes.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if not options["keep"]:
            User.objects.filter(email__in=DEMO_SELLERS).delete()
            self.stdout.write("Vendedores de demostración anteriores eliminados.")

        admin, admin_created = User.objects.get_or_create(
            email=ADMIN_EMAIL,
            defaults={
                "full_name": "Administrador CubaPlace",
                "is_staff": True,
                "is_superuser": True,
                "is_seller": False,
            },
        )
        admin.is_staff = True
        admin.is_superuser = True
        admin.full_name = admin.full_name or "Administrador CubaPlace"
        if admin_created:
            admin.set_password(ADMIN_PASSWORD)
        admin.save()
        admin_password_display = ADMIN_PASSWORD if admin_created else "(sin cambios)"

        plans = {plan.slug: plan for plan in Plan.objects.all()}
        today = timezone.localdate()

        sellers = {
            "maria@cubaplace.app": {
                "full_name": "María Fernández",
                "phone": "+53 5555 1234",
                "whatsapp": "+53 5555 1234",
                "is_verified": True,
                "plan": "profesional",
                "status": Subscription.Status.ACTIVE,
                "start": today - timedelta(days=5),
                "end": today + timedelta(days=25),
                "admin_notes": (
                    "Clienta recurrente. Prefiere contacto por WhatsApp y "
                    "renovó el plan Profesional este mes."
                ),
            },
            "carlos@cubaplace.app": {
                "full_name": "Carlos Pérez",
                "phone": "+53 5555 8765",
                "whatsapp": "+53 5555 8765",
                "is_verified": False,
                "plan": "basico",
                "status": Subscription.Status.EXPIRED,
                "start": today - timedelta(days=40),
                "end": today - timedelta(days=10),
            },
            "lucia@cubaplace.app": {
                "full_name": "Lucía Torres",
                "phone": "+53 5555 4321",
                "whatsapp": "+53 5555 4321",
                "is_verified": True,
                "plan": "agencia",
                "status": Subscription.Status.SUSPENDED,
                "start": today - timedelta(days=20),
                "end": today + timedelta(days=15),
            },
            "agencia@cubaplace.app": {
                "full_name": "Agencia Horizonte",
                "phone": "+53 5555 9090",
                "whatsapp": "+53 5555 9090",
                "is_verified": True,
                "plan": "profesional",
                "status": Subscription.Status.ACTIVE,
                "start": today - timedelta(days=10),
                "end": today + timedelta(days=20),
            },
        }

        users = {}
        for email, data in sellers.items():
            user = User.objects.create_user(
                email=email,
                password=DEMO_PASSWORD,
                full_name=data["full_name"],
                phone=data["phone"],
                whatsapp=data["whatsapp"],
                is_verified=data["is_verified"],
                email_verified=True,
                admin_notes=data.get("admin_notes", ""),
            )
            users[email] = user
            plan = plans[data["plan"]]
            Subscription.objects.create(
                seller=user,
                plan=plan,
                status=data["status"],
                started_at=data["start"],
                current_period_start=data["start"],
                current_period_end=data["end"],
            )

        created_properties = []
        for index, data in enumerate(PROPERTIES):
            owner = users[data["owner"]]
            property_obj = Property(
                owner=owner,
                title=data["title"],
                description=data["description"],
                property_type=data["property_type"],
                listing_type=data.get("listing_type", "sale"),
                status=Property.Status.PUBLISHED,
                price=Decimal(data["price"]),
                bedrooms=data["bedrooms"],
                bathrooms=Decimal(data["bathrooms"]),
                area_m2=data["area_m2"],
                land_m2=data.get("land_m2", 0),
                parking_spaces=data.get("parking_spaces", 0),
                year_built=data.get("year_built"),
                address=data["address"],
                neighborhood=data.get("neighborhood", ""),
                city=data["city"],
                province=data["province"],
                latitude=Decimal(data["lat"]),
                longitude=Decimal(data["lng"]),
                amenities=data["amenities"],
                contact_name=owner.full_name,
                contact_phone=owner.phone,
                contact_whatsapp=owner.whatsapp,
                is_featured=data["featured"],
                views_count=data["views"],
            )
            property_obj.cover_image.save(
                f"cover-{index}.jpg", make_house_image(index), save=False
            )
            property_obj.save()

            for variant in range(3):
                gallery = PropertyImage(
                    property=property_obj,
                    caption=f"Vista {variant + 1}",
                    sort_order=variant,
                )
                gallery.image.save(
                    f"gallery-{index}-{variant}.jpg",
                    make_house_image(index, variant + 1),
                    save=False,
                )
                gallery.save()

            created_properties.append(property_obj)

        # Un borrador y un vendido para probar todos los estados.
        draft = Property.objects.create(
            owner=users["maria@cubaplace.app"],
            title="Proyecto de casa en Guanabo (borrador)",
            description="Borrador de ejemplo que solo ve su propietaria.",
            property_type="house",
            status=Property.Status.DRAFT,
            price=Decimal("75000.00"),
            bedrooms=3,
            bathrooms=Decimal("2.0"),
            area_m2=160,
            address="Guanabo",
            neighborhood="Guanabo",
            city="La Habana",
            province="La Habana",
            contact_name="María Fernández",
            contact_phone="+53 5555 1234",
            contact_whatsapp="+53 5555 1234",
        )
        draft.cover_image.save("draft.jpg", make_house_image(99), save=False)
        draft.save()

        sold = Property.objects.create(
            owner=users["carlos@cubaplace.app"],
            title="Casa vendida en Marianao (ejemplo)",
            description="Anuncio de ejemplo marcado como vendido.",
            property_type="house",
            status=Property.Status.SOLD,
            price=Decimal("70000.00"),
            bedrooms=2,
            bathrooms=Decimal("1.0"),
            area_m2=110,
            address="Marianao",
            neighborhood="Marianao",
            city="La Habana",
            province="La Habana",
            contact_name="Carlos Pérez",
            contact_phone="+53 5555 8765",
            contact_whatsapp="+53 5555 8765",
        )
        sold.cover_image.save("sold.jpg", make_house_image(98), save=False)
        sold.save()

        # Contactos de ejemplo para la bandeja del vendedor.
        Lead.objects.create(
            property=created_properties[0],
            seller=users["maria@cubaplace.app"],
            name="Jorge Ramírez",
            phone="+53 5555 1111",
            email="jorge@example.com",
            message=(
                "Me interesa la villa. ¿Acepta permuta por un apartamento en "
                "Vedado y efectivo?"
            ),
            status=Lead.Status.NEW,
        )
        Lead.objects.create(
            property=created_properties[2],
            seller=users["maria@cubaplace.app"],
            name="Elena Suárez",
            phone="+53 5555 2222",
            message="¿La casa colonial tiene licencia para renta turística?",
            status=Lead.Status.CONTACTED,
            seller_notes="Llamada realizada. Enviar fotos del patio.",
        )
        Lead.objects.create(
            property=created_properties[4],
            seller=users["carlos@cubaplace.app"],
            name="Daniel Mesa",
            email="daniel@example.com",
            message="Quisiera coordinar una visita el próximo fin de semana.",
            status=Lead.Status.NEW,
        )

        self.stdout.write(self.style.SUCCESS("Datos de demostración creados."))
        self.stdout.write("")
        self.stdout.write("  Panel admin Django: http://127.0.0.1:8000/admin/")
        self.stdout.write(f"  Admin SaaS:         {ADMIN_EMAIL} / {admin_password_display}")
        self.stdout.write(f"  Vendedores:         {', '.join(DEMO_SELLERS)}")
        self.stdout.write(f"  Contraseña:         {DEMO_PASSWORD}")
        self.stdout.write("")
        self.stdout.write("  Vencido: carlos · Suspendido: lucia · Activos: maria y agencia")
