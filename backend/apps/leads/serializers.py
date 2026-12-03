from rest_framework import serializers

from .models import Lead


class LeadCreateSerializer(serializers.ModelSerializer):
    website = serializers.CharField(
        required=False,
        allow_blank=True,
        write_only=True,
        help_text="Campo trampa anti-spam. Debe quedar vacío.",
    )

    class Meta:
        model = Lead
        fields = ("name", "email", "phone", "message", "website")
        extra_kwargs = {
            "email": {"required": False, "allow_blank": True},
            "phone": {"required": False, "allow_blank": True},
        }

    def validate(self, attrs):
        if attrs.get("website"):
            raise serializers.ValidationError(
                "No pudimos validar el formulario. Inténtalo de nuevo."
            )
        attrs.pop("website", None)
        if not attrs.get("email") and not attrs.get("phone"):
            raise serializers.ValidationError(
                "Deja un teléfono o un correo para que puedan contactarte."
            )
        if len(attrs.get("message", "").strip()) < 10:
            raise serializers.ValidationError(
                {"message": "Cuéntanos un poco más (mínimo 10 caracteres)."}
            )
        return attrs

    def create(self, validated_data):
        request = self.context["request"]
        property_obj = self.context["property"]
        return Lead.objects.create(
            property=property_obj,
            seller=property_obj.owner,
            ip_address=request.META.get("REMOTE_ADDR"),
            user_agent=request.META.get("HTTP_USER_AGENT", "")[:300],
            **validated_data,
        )


class LeadSerializer(serializers.ModelSerializer):
    property_title = serializers.CharField(source="property.title", read_only=True)
    property_slug = serializers.SlugField(source="property.slug", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    seller_email = serializers.EmailField(source="seller.email", read_only=True)
    seller_name = serializers.CharField(source="seller.display_name", read_only=True)

    class Meta:
        model = Lead
        fields = (
            "id",
            "property",
            "property_title",
            "property_slug",
            "seller_email",
            "seller_name",
            "name",
            "email",
            "phone",
            "message",
            "status",
            "status_display",
            "seller_notes",
            "source",
            "created_at",
        )
        read_only_fields = (
            "id",
            "property",
            "property_title",
            "property_slug",
            "name",
            "email",
            "phone",
            "message",
            "source",
            "created_at",
        )
