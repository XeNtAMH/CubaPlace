from django.contrib.auth import get_user_model
from rest_framework import serializers

from apps.billing.serializers import PlanSerializer, SubscriptionSerializer

User = get_user_model()


class AdminSellerSerializer(serializers.ModelSerializer):
    display_name = serializers.CharField(read_only=True)
    subscription = serializers.SerializerMethodField()
    properties_total = serializers.IntegerField(read_only=True)
    properties_published = serializers.IntegerField(read_only=True)
    properties_public = serializers.SerializerMethodField()
    leads_total = serializers.IntegerField(read_only=True)

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "full_name",
            "display_name",
            "phone",
            "whatsapp",
            "is_verified",
            "email_verified",
            "admin_notes",
            "is_active",
            "created_at",
            "subscription",
            "properties_total",
            "properties_published",
            "properties_public",
            "leads_total",
        )

    def get_subscription(self, obj):
        subscription = getattr(obj, "subscription", None)
        if not subscription:
            return None
        return SubscriptionSerializer(
            subscription, context=self.context
        ).data

    def get_properties_public(self, obj):
        subscription = getattr(obj, "subscription", None)
        if not obj.is_active or not subscription or not subscription.has_access:
            return 0
        return obj.properties_published


class AdminAuditLogSerializer(serializers.Serializer):
    id = serializers.IntegerField(read_only=True)
    actor_email = serializers.EmailField(source="actor.email", read_only=True)
    action = serializers.CharField(read_only=True)
    target_type = serializers.CharField(read_only=True)
    target_id = serializers.CharField(read_only=True)
    metadata = serializers.JSONField(read_only=True)
    ip_address = serializers.CharField(read_only=True)
    created_at = serializers.DateTimeField(read_only=True)


class AdminPlanSerializer(PlanSerializer):
    class Meta(PlanSerializer.Meta):
        fields = PlanSerializer.Meta.fields
