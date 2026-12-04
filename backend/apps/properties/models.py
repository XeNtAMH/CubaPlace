import secrets

from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils import timezone
from django.utils.text import slugify

from apps.billing.models import Currency, Subscription


class PropertyType(models.TextChoices):
    HOUSE = "house", "Casa"
    APARTMENT = "apartment", "Apartamento"
    LAND = "land", "Terreno"
    COMMERCIAL = "commercial", "Local comercial"
    OTHER = "other", "Otro"


class ListingType(models.TextChoices):
    SALE = "sale", "Venta"
    RENT = "rent", "Alquiler"


class PropertyQuerySet(models.QuerySet):
    def alive(self):
        return self.filter(deleted_at__isnull=True)

    def public(self):
        """Anuncios realmente visibles para un visitante anónimo.

        La visibilidad no se "guarda" en cada anuncio: se deriva del estado de
        la suscripción. Así, suspender o reactivar una cuenta es instantáneo y
        no hay riesgo de dejar anuncios desincronizados.

        El personal del SaaS (administrador) siempre tiene acceso total, por lo
        que sus anuncios no dependen de una suscripción real.
        """
        today = timezone.localdate()
        active_access = Q(owner__is_staff=True) | (
            Q(
                owner__subscription__status__in=[
                    Subscription.Status.TRIALING,
                    Subscription.Status.ACTIVE,
                ]
            )
            & (
                Q(owner__subscription__current_period_end__gte=today)
                | Q(owner__subscription__current_period_end__isnull=True)
            )
        )
        return (
            self.alive()
            .filter(
                status=Property.Status.PUBLISHED,
                admin_hidden=False,
                owner__is_active=True,
            )
            .filter(active_access)
        )


class Property(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Borrador"
        PUBLISHED = "published", "Publicado"
        SOLD = "sold", "Vendido"
        ARCHIVED = "archived", "Archivado"

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="properties",
    )
    title = models.CharField(max_length=160)
    slug = models.SlugField(max_length=190, unique=True, blank=True)
    description = models.TextField()

    property_type = models.CharField(
        max_length=20, choices=PropertyType.choices, default=PropertyType.HOUSE
    )
    listing_type = models.CharField(
        max_length=10, choices=ListingType.choices, default=ListingType.SALE
    )
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.DRAFT
    )

    price = models.DecimalField(max_digits=14, decimal_places=2)
    currency = models.CharField(
        max_length=3, choices=Currency.choices, default=Currency.USD
    )

    bedrooms = models.PositiveSmallIntegerField(default=0)
    bathrooms = models.DecimalField(max_digits=3, decimal_places=1, default=0)
    area_m2 = models.PositiveIntegerField("metros cuadrados", default=0)
    land_m2 = models.PositiveIntegerField("metros de terreno", default=0)
    parking_spaces = models.PositiveSmallIntegerField(default=0)
    year_built = models.PositiveSmallIntegerField(null=True, blank=True)

    address = models.CharField(max_length=255)
    neighborhood = models.CharField("reparto / barrio", max_length=120, blank=True)
    city = models.CharField(max_length=120)
    province = models.CharField(max_length=120)
    country = models.CharField(max_length=80, default="Cuba")
    latitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )
    longitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )

    amenities = models.JSONField(default=list, blank=True)

    contact_name = models.CharField(max_length=120, blank=True)
    contact_phone = models.CharField(max_length=30, blank=True)
    contact_whatsapp = models.CharField(max_length=30, blank=True)

    cover_image = models.ImageField(
        upload_to="properties/covers/%Y/%m/", null=True, blank=True
    )
    is_featured = models.BooleanField(default=False)

    admin_hidden = models.BooleanField(default=False)
    admin_hidden_reason = models.CharField(max_length=255, blank=True)

    views_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    published_at = models.DateTimeField(null=True, blank=True)
    deleted_at = models.DateTimeField(null=True, blank=True)

    objects = PropertyQuerySet.as_manager()

    class Meta:
        ordering = ("-created_at",)
        verbose_name = "anuncio"
        verbose_name_plural = "anuncios"
        indexes = [
            models.Index(fields=["status", "admin_hidden", "deleted_at"]),
            models.Index(fields=["city", "property_type"]),
            models.Index(fields=["-created_at"]),
        ]

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = self._build_unique_slug()
        if self.status == self.Status.PUBLISHED and not self.published_at:
            self.published_at = timezone.now()
        super().save(*args, **kwargs)

    def _build_unique_slug(self) -> str:
        base = slugify(self.title)[:150] or "inmueble"
        candidate = base
        while Property.objects.filter(slug=candidate).exists():
            candidate = f"{base}-{secrets.token_hex(3)}"
        return candidate

    def soft_delete(self):
        self.deleted_at = timezone.now()
        self.save(update_fields=["deleted_at", "updated_at"])

    @property
    def visibility(self) -> str:
        """Estado efectivo que explica por qué un anuncio se ve o no."""
        if self.deleted_at:
            return "deleted"
        if self.admin_hidden:
            return "hidden_moderation"
        if self.status != self.Status.PUBLISHED:
            return self.status
        if not self.owner.is_active:
            return "hidden_account"
        if self.owner.is_staff:
            return "public"
        subscription = getattr(self.owner, "subscription", None)
        if subscription is None or not subscription.has_access:
            return "hidden_subscription"
        return "public"

    @property
    def is_public(self) -> bool:
        return self.visibility == "public"

    @property
    def cover_url(self):
        return self.cover_image.url if self.cover_image else None


class PropertyImage(models.Model):
    property = models.ForeignKey(
        Property, on_delete=models.CASCADE, related_name="images"
    )
    image = models.ImageField(upload_to="properties/gallery/%Y/%m/")
    caption = models.CharField(max_length=160, blank=True)
    sort_order = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("sort_order", "id")
        verbose_name = "imagen"
        verbose_name_plural = "imágenes"

    def __str__(self):
        return f"Imagen de {self.property.title}"
