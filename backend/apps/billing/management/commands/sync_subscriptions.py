"""Sincroniza suscripciones vencidas por fecha.

Uso:
    python manage.py sync_subscriptions

La visibilidad del catálogo ya se calcula con la fecha, así que este comando
no es imprescindible para ocultar anuncios. Sirve para mantener coherentes los
reportes administrativos y puede programarse con cron o Celery.
"""

from django.core.management.base import BaseCommand

from apps.billing.services import sync_expired_subscriptions


class Command(BaseCommand):
    help = "Marca como vencidas las suscripciones que pasaron su fecha de corte."

    def handle(self, *args, **options):
        updated = sync_expired_subscriptions()
        self.stdout.write(
            self.style.SUCCESS(f"Suscripciones actualizadas: {updated}")
        )
