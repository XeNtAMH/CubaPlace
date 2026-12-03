from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from .models import Plan, Subscription, add_months

DEFAULT_TRIAL_DAYS = 14


def get_default_plan() -> Plan | None:
    return (
        Plan.objects.filter(is_active=True)
        .order_by("sort_order", "price")
        .first()
    )


@transaction.atomic
def start_trial(user, *, days: int = DEFAULT_TRIAL_DAYS, plan: Plan | None = None):
    """Crea la suscripción de prueba de un vendedor recién registrado."""
    plan = plan or get_default_plan()
    if plan is None:
        return None

    today = timezone.localdate()
    subscription, _ = Subscription.objects.get_or_create(
        seller=user,
        defaults={
            "plan": plan,
            "status": Subscription.Status.TRIALING,
            "started_at": today,
            "current_period_start": today,
            "current_period_end": today + timedelta(days=days),
        },
    )
    return subscription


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

    Si aún quedan días del periodo actual, el nuevo mes empieza al terminar el
    periodo vigente para no perder días.
    """
    today = timezone.localdate()

    if plan is not None:
        subscription.plan = plan

    if subscription.current_period_end and subscription.current_period_end >= today:
        period_start = subscription.current_period_end + timedelta(days=1)
    else:
        period_start = today

    period_end = add_months(period_start, 1) - timedelta(days=1)

    subscription.status = Subscription.Status.ACTIVE
    subscription.current_period_start = period_start
    subscription.current_period_end = period_end
    if notes:
        subscription.notes = (
            f"{subscription.notes}\n[{today}] Activada: {notes}".strip()
        )
    subscription.save(
        update_fields=[
            "plan",
            "status",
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
