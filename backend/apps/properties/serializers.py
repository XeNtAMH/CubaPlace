from rest_framework import serializers

from apps.common.images import optimize_image
from .models import Property, PropertyImage

VISIBILITY_LABELS = {
    "public": "Visible al público",
    "hidden_subscription": "Oculto: suscripción vencida",
    "hidden_moderation": "Oculto por moderación",
    "hidden_account": "Oculto: cuenta desactivada",
    "draft": "Borrador",
    "sold": "Vendido",
    "archived": "Archivado",
    "deleted": "Eliminado",
}


class OwnerPublicSerializer(serializers.Serializer):
    id = serializers.IntegerField(read_only=True)
    display_name = serializers.CharField(read_only=True)
    is_verified = serializers.BooleanField(read_only=True)
    member_since = serializers.SerializerMethodField()

    def get_member_since(self, obj):
        return obj.date_joined.year


class PropertyImageSerializer(serializers.ModelSerializer):
    url = serializers.ImageField(source="image", read_only=True)

    class Meta:
        model = PropertyImage
        fields = ("id", "url", "caption", "sort_order", "created_at")


class PublicPropertyListSerializer(serializers.ModelSerializer):
    cover_url = serializers.SerializerMethodField()
    property_type_display = serializers.CharField(
        source="get_property_type_display", read_only=True
    )
    listing_type_display = serializers.CharField(
        source="get_listing_type_display", read_only=True
    )
    owner = OwnerPublicSerializer(read_only=True)

    class Meta:
        model = Property
        fields = (
            "id",
            "slug",
            "title",
            "cover_url",
            "price",
            "currency",
            "property_type",
            "property_type_display",
            "listing_type",
            "listing_type_display",
            "bedrooms",
            "bathrooms",
            "area_m2",
            "neighborhood",
            "city",
            "province",
            "is_featured",
            "owner",
            "published_at",
        )

    def get_cover_url(self, obj):
        if not obj.cover_image:
            return None
        request = self.context.get("request")
        url = obj.cover_image.url
        return request.build_absolute_uri(url) if request else url


class PublicPropertyDetailSerializer(PublicPropertyListSerializer):
    images = PropertyImageSerializer(many=True, read_only=True)
    contact_name = serializers.SerializerMethodField()
    contact_phone = serializers.SerializerMethodField()
    contact_whatsapp = serializers.SerializerMethodField()

    class Meta(PublicPropertyListSerializer.Meta):
        fields = PublicPropertyListSerializer.Meta.fields + (
            "description",
            "status",
            "address",
            "country",
            "land_m2",
            "parking_spaces",
            "year_built",
            "latitude",
            "longitude",
            "amenities",
            "contact_name",
            "contact_phone",
            "contact_whatsapp",
            "images",
            "views_count",
            "created_at",
            "updated_at",
        )

    def get_contact_name(self, obj):
        return obj.contact_name or obj.owner.display_name

    def get_contact_phone(self, obj):
        return obj.contact_phone or obj.owner.phone

    def get_contact_whatsapp(self, obj):
        return obj.contact_whatsapp or obj.owner.whatsapp or obj.owner.phone


class SellerPropertySerializer(serializers.ModelSerializer):
    images = PropertyImageSerializer(many=True, read_only=True)
    cover_url = serializers.SerializerMethodField()
    visibility = serializers.CharField(read_only=True)
    visibility_label = serializers.SerializerMethodField()
    property_type_display = serializers.CharField(
        source="get_property_type_display", read_only=True
    )
    listing_type_display = serializers.CharField(
        source="get_listing_type_display", read_only=True
    )
    leads_count = serializers.SerializerMethodField()

    class Meta:
        model = Property
        fields = (
            "id",
            "slug",
            "title",
            "description",
            "property_type",
            "property_type_display",
            "listing_type",
            "listing_type_display",
            "status",
            "price",
            "currency",
            "bedrooms",
            "bathrooms",
            "area_m2",
            "land_m2",
            "parking_spaces",
            "year_built",
            "address",
            "neighborhood",
            "city",
            "province",
            "country",
            "latitude",
            "longitude",
            "amenities",
            "contact_name",
            "contact_phone",
            "contact_whatsapp",
            "cover_image",
            "cover_url",
            "is_featured",
            "visibility",
            "visibility_label",
            "views_count",
            "leads_count",
            "created_at",
            "updated_at",
            "published_at",
            "images",
        )
        read_only_fields = (
            "id",
            "slug",
            "is_featured",
            "views_count",
            "created_at",
            "updated_at",
            "published_at",
        )
        extra_kwargs = {
            "cover_image": {"required": False, "allow_null": True},
        }

    def get_cover_url(self, obj):
        if not obj.cover_image:
            return None
        request = self.context.get("request")
        url = obj.cover_image.url
        return request.build_absolute_uri(url) if request else url

    def get_visibility_label(self, obj):
        return VISIBILITY_LABELS.get(obj.visibility, obj.visibility)

    def get_leads_count(self, obj):
        annotated = getattr(obj, "leads_count", None)
        return annotated if annotated is not None else obj.leads.count()

    def validate_amenities(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("Debe ser una lista de textos.")
        cleaned = [str(item).strip()[:60] for item in value if str(item).strip()]
        if len(cleaned) > 30:
            raise serializers.ValidationError("Máximo 30 comodidades.")
        return cleaned

    def validate(self, attrs):
        request = self.context.get("request")
        user = request.user if request else None
        new_status = attrs.get("status", self.instance.status if self.instance else None)

        if (
            new_status == Property.Status.PUBLISHED
            and user
            and not user.is_staff
        ):
            was_published = bool(
                self.instance and self.instance.status == Property.Status.PUBLISHED
            )
            subscription = getattr(user, "subscription", None)

            # Solo se bloquea el paso a "publicado". Un anuncio que ya estaba
            # publicado puede seguir editándose aunque el plan haya vencido:
            # seguirá oculto hasta que el administrador lo reactive.
            if not was_published and (
                subscription is None or not subscription.has_access
            ):
                raise serializers.ValidationError(
                    {
                        "status": (
                            "Tu cuenta aún no está activa. Realiza el pago por "
                            "Transfermóvil y contacta al administrador para "
                            "activar tu plan. Mientras tanto puedes guardar el "
                            "anuncio como borrador."
                        )
                    }
                )

            if (
                subscription
                and subscription.has_access
                and subscription.plan.max_active_listings
            ):
                published = user.properties.alive().filter(
                    status=Property.Status.PUBLISHED
                )
                if self.instance:
                    published = published.exclude(pk=self.instance.pk)
                if published.count() >= subscription.plan.max_active_listings:
                    raise serializers.ValidationError(
                        {
                            "status": (
                                f"Tu plan {subscription.plan.name} permite "
                                f"{subscription.plan.max_active_listings} anuncios "
                                "publicados. Archiva uno o mejora tu plan."
                            )
                        }
                    )
        return attrs

    def create(self, validated_data):
        cover = validated_data.get("cover_image")
        if cover:
            validated_data["cover_image"] = optimize_image(cover)
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            validated_data.setdefault("owner", request.user)
            validated_data["contact_name"] = (
                validated_data.get("contact_name") or request.user.display_name
            )
            validated_data["contact_phone"] = (
                validated_data.get("contact_phone") or request.user.phone
            )
            validated_data["contact_whatsapp"] = (
                validated_data.get("contact_whatsapp") or request.user.whatsapp
            )
        return super().create(validated_data)

    def update(self, instance, validated_data):
        cover = validated_data.get("cover_image")
        if cover and not isinstance(cover, str):
            validated_data["cover_image"] = optimize_image(cover)
        return super().update(instance, validated_data)


class AdminPropertySerializer(SellerPropertySerializer):
    owner_email = serializers.EmailField(source="owner.email", read_only=True)
    owner_name = serializers.CharField(source="owner.display_name", read_only=True)
    owner_phone = serializers.CharField(source="owner.phone", read_only=True)
    admin_hidden = serializers.BooleanField(read_only=True)
    admin_hidden_reason = serializers.CharField(read_only=True)

    class Meta(SellerPropertySerializer.Meta):
        fields = SellerPropertySerializer.Meta.fields + (
            "owner_email",
            "owner_name",
            "owner_phone",
            "admin_hidden",
            "admin_hidden_reason",
            "deleted_at",
        )
