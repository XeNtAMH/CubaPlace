from datetime import date

from django.conf import settings
from django.db import models
from django.utils import timezone


class Currency(models.TextChoices):
    USD = "USD", "USD"
    EUR = "EUR", "EUR"
    CUP = "CUP", "CUP"
    MLC = "MLC", "MLC"


class Plan(models.Model):
    name = models.CharField(max_length=80)
    slug = models.SlugField(unique=True)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    currency = models.CharField(
        max_length=3, choices=Currency.choices, default=Currency.CUP
    )
    billing_period_months = models.PositiveSmallIntegerField(default=1)
    max_active_listings = models.PositiveSmallIntegerField(
        default=3, help_text="0 = sin límite"
    )
    max_images_per_property = models.PositiveSmallIntegerField(default=8)
    features = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("sort_order", "price")
        verbose_name = "plan"
        verbose_name_plural = "planes"

    def __str__(self):
        return f"{self.name} ({self.price} {self.currency}/{self.billing_period_months} mes)"


class Subscription(models.Model):
    class Status(models.TextChoices):
        TRIALING = "trialing", "Prueba"
        ACTIVE = "active", "Activa"
        PAST_DUE = "past_due", "Renovación pendiente"
        SUSPENDED = "suspended", "Suspendida"
        EXPIRED = "expired", "Vencida"
        CANCELED = "canceled", "Cancelada"

    seller = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="subscription",
    )
    plan = models.ForeignKey(
        Plan, on_delete=models.PROTECT, related_name="subscriptions"
    )
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.TRIALING
    )
    started_at = models.DateField(default=timezone.localdate)
    current_period_start = models.DateField(default=timezone.localdate)
    current_period_end = models.DateField(null=True, blank=True)
    auto_renew = models.BooleanField(default=False)
    notes = models.TextField(blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "suscripción"
        verbose_name_plural = "suscripciones"

    def __str__(self):
        return f"{self.seller.email} · {self.plan.name} · {self.status}"

    @property
    def is_expired_by_date(self) -> bool:
        return bool(
            self.current_period_end and self.current_period_end < timezone.localdate()
        )

    @property
    def has_access(self) -> bool:
        return self.status in {self.Status.TRIALING, self.Status.ACTIVE} and not self.is_expired_by_date

    @property
    def effective_status(self) -> str:
        if self.status in {self.Status.TRIALING, self.Status.ACTIVE} and self.is_expired_by_date:
            return self.Status.EXPIRED
        return self.status

    @property
    def is_permanent(self) -> bool:
        """Una suscripción sin fecha de corte es permanente (solo el admin)."""
        return self.current_period_end is None

    @property
    def days_left(self) -> int:
        if not self.current_period_end:
            return 0
        return max((self.current_period_end - timezone.localdate()).days, 0)


def add_months(start: date, months: int) -> date:
    """Suma meses conservando el día cuando sea posible (31 ene -> 28 feb)."""
    import calendar

    month_index = start.month - 1 + months
    year = start.year + month_index // 12
    month = month_index % 12 + 1
    day = min(start.day, calendar.monthrange(year, month)[1])
    return date(year, month, day)
