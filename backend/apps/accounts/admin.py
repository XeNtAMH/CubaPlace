from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    ordering = ("email",)
    list_display = (
        "email",
        "full_name",
        "phone",
        "is_verified",
        "email_verified",
        "is_active",
        "is_staff",
        "created_at",
    )
    list_filter = (
        "is_verified",
        "email_verified",
        "is_active",
        "is_staff",
        "is_seller",
    )
    search_fields = ("email", "full_name", "phone", "whatsapp")
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        (
            "Datos personales",
            {
                "fields": (
                    "full_name",
                    "phone",
                    "whatsapp",
                    "is_verified",
                    "email_verified",
                )
            },
        ),
        (
            "Notas internas",
            {
                "fields": ("admin_notes",),
                "description": (
                    "Información privada del vendedor. Solo la ve el equipo "
                    "administrador."
                ),
            },
        ),
        (
            "Permisos",
            {
                "fields": (
                    "is_active",
                    "is_staff",
                    "is_superuser",
                    "is_seller",
                    "groups",
                    "user_permissions",
                )
            },
        ),
        ("Fechas", {"fields": ("last_login", "date_joined", "created_at")}),
    )
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": ("email", "full_name", "password1", "password2"),
            },
        ),
    )
    readonly_fields = ("created_at", "last_login", "date_joined")
