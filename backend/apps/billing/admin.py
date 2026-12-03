from django.contrib import admin, messages

from .models import Plan, Subscription
from .services import activate_subscription, suspend_subscription


@admin.register(Plan)
class PlanAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "price",
        "currency",
        "billing_period_months",
        "max_active_listings",
        "is_active",
    )
    list_editable = ("price", "is_active")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Subscription)
class SubscriptionAdmin(admin.ModelAdmin):
    list_display = (
        "seller",
        "plan",
        "status",
        "effective_status",
        "current_period_end",
        "days_left",
    )
    list_filter = ("status", "plan")
    search_fields = ("seller__email", "seller__full_name")
    autocomplete_fields = ("seller",)
    actions = ("action_activate_one_month", "action_suspend")

    @admin.display(description="Estado real")
    def effective_status(self, obj):
        return obj.effective_status

    @admin.action(description="Activar 1 mes con el plan actual")
    def action_activate_one_month(self, request, queryset):
        for subscription in queryset:
            activate_subscription(subscription, activated_by=request.user)
        self.message_user(
            request, "Suscripciones activadas por un mes.", messages.SUCCESS
        )

    @admin.action(description="Suspender (oculta sus anuncios)")
    def action_suspend(self, request, queryset):
        for subscription in queryset:
            suspend_subscription(subscription, reason="Acción manual desde Django admin")
        self.message_user(
            request, "Suscripciones suspendidas.", messages.WARNING
        )
