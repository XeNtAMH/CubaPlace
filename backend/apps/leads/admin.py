from django.contrib import admin

from .models import Lead


@admin.register(Lead)
class LeadAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "property",
        "seller",
        "status",
        "phone",
        "email",
        "created_at",
    )
    list_filter = ("status", "created_at")
    search_fields = ("name", "email", "phone", "property__title", "seller__email")
    autocomplete_fields = ("property", "seller")
    readonly_fields = ("ip_address", "user_agent", "source", "created_at")
    date_hierarchy = "created_at"
