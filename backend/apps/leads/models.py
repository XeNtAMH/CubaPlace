from django.conf import settings
from django.db import models


class Lead(models.Model):
    """Contacto de un interesado. No requiere cuenta de comprador."""

    class Status(models.TextChoices):
        NEW = "new", "Nuevo"
        CONTACTED = "contacted", "Contactado"
        CLOSED = "closed", "Cerrado"
        SPAM = "spam", "Spam"

    property = models.ForeignKey(
        "properties.Property", on_delete=models.CASCADE, related_name="leads"
    )
    seller = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="leads"
    )
    name = models.CharField(max_length=120)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=30, blank=True)
    message = models.TextField()
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.NEW
    )
    seller_notes = models.TextField(blank=True)
    source = models.CharField(max_length=40, default="web")
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=300, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        verbose_name = "contacto"
        verbose_name_plural = "contactos"
        indexes = [models.Index(fields=["seller", "status"])]

    def __str__(self):
        return f"{self.name} · {self.property.title}"
