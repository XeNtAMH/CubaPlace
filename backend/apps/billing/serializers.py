from rest_framework import serializers

from .models import Plan, Subscription


class PlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = Plan
        fields = (
            "id",
            "name",
            "slug",
            "description",
            "price",
            "currency",
            "billing_period_months",
            "max_active_listings",
            "max_images_per_property",
            "features",
            "is_active",
            "sort_order",
        )


class SubscriptionSerializer(serializers.ModelSerializer):
    plan = PlanSerializer(read_only=True)
    plan_name = serializers.CharField(source="plan.name", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    effective_status = serializers.CharField(read_only=True)
    has_access = serializers.BooleanField(read_only=True)
    is_permanent = serializers.BooleanField(read_only=True)
    days_left = serializers.IntegerField(read_only=True)
    seller_email = serializers.EmailField(source="seller.email", read_only=True)

    class Meta:
        model = Subscription
        fields = (
            "id",
            "seller_email",
            "plan",
            "plan_name",
            "status",
            "status_display",
            "effective_status",
            "has_access",
            "is_permanent",
            "days_left",
            "started_at",
            "current_period_start",
            "current_period_end",
            "auto_renew",
            "notes",
            "updated_at",
        )
