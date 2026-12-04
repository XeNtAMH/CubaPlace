from django.conf import settings
from django.db import models


class AuditLog(models.Model):
    """Rastro de acciones sensibles (suspender cuentas, ocultar anuncios...)."""

    class Action(models.TextChoices):
        SUSPEND_SELLER = "suspend_seller", "Suspender vendedor"
        ACTIVATE_SELLER = "activate_seller", "Activar vendedor"
        CHANGE_PLAN = "change_plan", "Cambiar plan del vendedor"
        HIDE_PROPERTY = "hide_property", "Ocultar anuncio"
        SHOW_PROPERTY = "show_property", "Mostrar anuncio"
        VERIFY_SELLER = "verify_seller", "Verificar vendedor"
        UPDATE_NOTES = "update_notes", "Actualizar notas del vendedor"

    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="audit_actions",
    )
    action = models.CharField(max_length=40, choices=Action.choices)
    target_type = models.CharField(max_length=40)
    target_id = models.CharField(max_length=40)
    metadata = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        verbose_name = "registro de auditoría"
        verbose_name_plural = "registros de auditoría"

    def __str__(self):
        return f"{self.action} -> {self.target_type}:{self.target_id}"


def log_action(*, actor, action, target, metadata=None, ip_address=None):
    return AuditLog.objects.create(
        actor=actor if getattr(actor, "is_authenticated", False) else None,
        action=action,
        target_type=target.__class__.__name__,
        target_id=str(getattr(target, "pk", "")),
        metadata=metadata or {},
        ip_address=ip_address,
    )
