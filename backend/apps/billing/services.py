from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from .models import Plan, Subscription, add_months


def get_default_plan() -> Plan | None:
    return (
        Plan.objects.filter(is_active=True)
        .order_by("sort_order", "price")
        .first()
    )


def get_best_plan() -> Plan | None:
    """Plan más completo: más anuncios, más fotos y mayor precio.

    ``max_active_listings == 0`` significa "sin límite", por eso se ordena
    manualmente en lugar de usar ``order_by`` (un 0 quedaría al final).
    """
    plans = list(Plan.objects.filter(is_active=True))
    if not plans:
        return None

    def score(plan: Plan):
        listings = plan.max_active_listings or 10**6
        return (listings, plan.max_images_per_property, plan.price)

    return max(plans, key=score)


class EffectiveSubscription:
    """Suscripción efectiva del administrador.

    No se guarda en la base de datos: el administrador siempre tiene el mejor
    plan, con acceso total y sin fecha de vencimiento. Así no depende de una
    fila real de ``Subscription`` que pueda quedar vencida o suspendida.
    """

    def __init__(self, user, plan: Plan):
        self.id = None
        self.seller = user
        self.plan = plan
        self.status = Subscription.Status.ACTIVE
        self.started_at = (
            user.date_joined.date() if user.date_joined else timezone.localdate()
        )
        self.current_period_start = self.started_at
        self.current_period_end = None
        self.auto_renew = True
        self.notes = "Acceso permanente de administrador."
        self.updated_at = timezone.now()

    @property
    def has_access(self) -> bool:
        return True

    @property
    def effective_status(self) -> str:
        return Subscription.Status.ACTIVE

    @property
    def is_permanent(self) -> bool:
        return True

    @property
    def days_left(self) -> int:
        return 0

    def get_status_display(self) -> str:
        return Subscription.Status.ACTIVE.label


def get_effective_subscription(user):
    """Suscripción real del vendedor o suscripción permanente del admin."""
    if not user or not getattr(user, "is_authenticated", False):
        return None
    if user.is_staff:
        plan = get_best_plan()
        if plan is None:
            return None
        return EffectiveSubscription(user, plan)
    return getattr(user, "subscription", None)


@transaction.atomic
def activate_subscription(
    subscription: Subscription,
    *,
    plan: Plan | None = None,
    activated_by=None,
    notes: str = "",
) -> Subscription:
    """Activa la suscripción por un mes con el plan elegido por el admin.

    El pago se coordina fuera de la plataforma (transferencia a la tarjeta BPA
    mediante Transfermóvil), por lo que aquí solo se actualiza el estado y el
    periodo. No se registra ningún pago.

    El periodo siempre empieza el día real de la activación. Así las fechas
    mostradas al vendedor coinciden con el momento en que el administrador
    confirma el pago.
    """
    today = timezone.localdate()

    if plan is not None:
        subscription.plan = plan

    subscription.status = Subscription.Status.ACTIVE
    subscription.started_at = today
    subscription.current_period_start = today
    subscription.current_period_end = add_months(today, 1) - timedelta(days=1)
    if notes:
        subscription.notes = (
            f"{subscription.notes}\n[{today}] Activada: {notes}".strip()
        )
    subscription.save(
        update_fields=[
            "plan",
            "status",
            "started_at",
            "current_period_start",
            "current_period_end",
            "notes",
            "updated_at",
        ]
    )
    return subscription


@transaction.atomic
def suspend_subscription(subscription: Subscription, *, reason: str = "") -> Subscription:
    subscription.status = Subscription.Status.SUSPENDED
    if reason:
        subscription.notes = (
            f"{subscription.notes}\n[{timezone.localdate()}] Suspendida: {reason}".strip()
        )
    subscription.save(update_fields=["status", "notes", "updated_at"])
    return subscription


def sync_expired_subscriptions() -> int:
    """Marca como vencidas las suscripciones que pasaron su fecha de corte.

    No es imprescindible para ocultar anuncios (la visibilidad se calcula con
    la fecha), pero mantiene los reportes administrativos coherentes.
    """
    today = timezone.localdate()
    return Subscription.objects.filter(
        status__in=[Subscription.Status.TRIALING, Subscription.Status.ACTIVE],
        current_period_end__lt=today,
    ).update(status=Subscription.Status.EXPIRED)
