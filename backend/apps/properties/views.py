from django.db.models import Count, F, Sum
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.billing.serializers import SubscriptionSerializer
from apps.billing.services import get_effective_subscription
from apps.common.images import optimize_image
from apps.leads.models import Lead
from apps.leads.serializers import LeadCreateSerializer, LeadSerializer
from .filters import PropertyFilter
from .models import Property, PropertyImage
from .serializers import (
    AdminPropertySerializer,
    PropertyImageSerializer,
    PublicPropertyDetailSerializer,
    PublicPropertyListSerializer,
    SellerPropertySerializer,
)


class ContactThrottle(ScopedRateThrottle):
    scope = "contact"


class PublicPropertyViewSet(viewsets.ReadOnlyModelViewSet):
    """Catálogo público. No requiere cuenta."""

    permission_classes = [permissions.AllowAny]
    filterset_class = PropertyFilter
    search_fields = ("title", "description", "city", "neighborhood", "address")
    ordering_fields = ("price", "area_m2", "created_at", "published_at")
    ordering = ("-is_featured", "-published_at", "-created_at")
    lookup_field = "slug"

    def get_queryset(self):
        return (
            Property.objects.public()
            .select_related("owner")
            .prefetch_related("images")
        )

    def get_serializer_class(self):
        if self.action == "retrieve":
            return PublicPropertyDetailSerializer
        return PublicPropertyListSerializer

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        Property.objects.filter(pk=instance.pk).update(
            views_count=F("views_count") + 1
        )
        instance.views_count += 1
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    @action(detail=False, methods=["get"])
    def featured(self, request):
        queryset = self.get_queryset().filter(is_featured=True)[:6]
        serializer = PublicPropertyListSerializer(
            queryset, many=True, context=self.get_serializer_context()
        )
        return Response(serializer.data)

    @action(
        detail=True,
        methods=["post"],
        permission_classes=[permissions.AllowAny],
        throttle_classes=[ContactThrottle],
    )
    def contact(self, request, slug=None):
        property_obj = self.get_object()
        serializer = LeadCreateSerializer(
            data=request.data,
            context={"request": request, "property": property_obj},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {"detail": "Mensaje enviado. El vendedor se pondrá en contacto contigo."},
            status=status.HTTP_201_CREATED,
        )


class PublicLocationsView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        rows = (
            Property.objects.public()
            .values("city", "province")
            .annotate(count=Count("id"))
            .order_by("-count", "city")
        )
        return Response(list(rows))


class PublicStatsView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        public = Property.objects.public()
        return Response(
            {
                "properties": public.count(),
                "cities": public.values("city").distinct().count(),
                "verified_sellers": public.filter(owner__is_verified=True)
                .values("owner")
                .distinct()
                .count(),
            }
        )


class MyDashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        properties = Property.objects.alive().filter(owner=user)
        public = Property.objects.public().filter(owner=user)
        subscription = get_effective_subscription(user)
        recent_leads = (
            Lead.objects.filter(seller=user)
            .select_related("property")
            .order_by("-created_at")[:5]
        )
        recent_properties = (
            properties.select_related("owner", "owner__subscription__plan")
            .prefetch_related("images")
            .annotate(leads_count=Count("leads", distinct=True))
            .order_by("-created_at")[:4]
        )

        return Response(
            {
                "properties": {
                    "total": properties.count(),
                    "published": properties.filter(
                        status=Property.Status.PUBLISHED
                    ).count(),
                    "visible": public.count(),
                    "drafts": properties.filter(status=Property.Status.DRAFT).count(),
                    "sold": properties.filter(status=Property.Status.SOLD).count(),
                },
                "views": properties.aggregate(total=Sum("views_count"))["total"] or 0,
                "leads": {
                    "total": Lead.objects.filter(seller=user).count(),
                    "new": Lead.objects.filter(
                        seller=user, status=Lead.Status.NEW
                    ).count(),
                },
                "subscription": (
                    SubscriptionSerializer(subscription).data
                    if subscription
                    else None
                ),
                "recent_leads": LeadSerializer(recent_leads, many=True).data,
                "recent_properties": SellerPropertySerializer(
                    recent_properties, many=True, context={"request": request}
                ).data,
            }
        )


class MyPropertyViewSet(viewsets.ModelViewSet):
    """CRUD de los anuncios del vendedor autenticado."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = SellerPropertySerializer
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    filterset_class = PropertyFilter
    search_fields = ("title", "city", "neighborhood", "address")
    ordering_fields = ("created_at", "price", "views_count")
    ordering = ("-created_at",)

    def get_queryset(self):
        return (
            Property.objects.alive()
            .filter(owner=self.request.user)
            .select_related("owner", "owner__subscription__plan")
            .prefetch_related("images")
            .annotate(leads_count=Count("leads", distinct=True))
        )

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def perform_destroy(self, instance):
        instance.soft_delete()

    @action(detail=True, methods=["post"])
    def publish(self, request, pk=None):
        if not request.user.is_staff:
            subscription = getattr(request.user, "subscription", None)
            if subscription is None or not subscription.has_access:
                return Response(
                    {
                        "detail": (
                            "Tu cuenta aún no está activa. Realiza el pago por "
                            "Transfermóvil y contacta al administrador para "
                            "activar tu plan. Mientras tanto puedes guardar el "
                            "anuncio como borrador."
                        )
                    },
                    status=status.HTTP_403_FORBIDDEN,
                )
        property_obj = self.get_object()
        property_obj.status = Property.Status.PUBLISHED
        property_obj.save(update_fields=["status", "published_at", "updated_at"])
        return Response(self.get_serializer(property_obj).data)

    @action(detail=True, methods=["post"])
    def unpublish(self, request, pk=None):
        property_obj = self.get_object()
        property_obj.status = Property.Status.DRAFT
        property_obj.save(update_fields=["status", "updated_at"])
        return Response(self.get_serializer(property_obj).data)

    @action(detail=True, methods=["post"])
    def mark_sold(self, request, pk=None):
        property_obj = self.get_object()
        property_obj.status = Property.Status.SOLD
        property_obj.save(update_fields=["status", "updated_at"])
        return Response(self.get_serializer(property_obj).data)

    def _plan_image_limit(self):
        if self.request.user.is_staff:
            return None
        subscription = getattr(self.request.user, "subscription", None)
        plan = subscription.plan if subscription else None
        return plan.max_images_per_property if plan else 8

    @action(detail=True, methods=["post"], url_path="images")
    def upload_image(self, request, pk=None):
        property_obj = self.get_object()
        image_file = request.FILES.get("image")
        if not image_file:
            return Response(
                {"detail": "Adjunta una imagen en el campo 'image'."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        image_limit = self._plan_image_limit()
        if image_limit is not None and property_obj.images.count() >= image_limit:
            return Response(
                {
                    "detail": (
                        f"Tu plan permite {image_limit} imágenes por anuncio. "
                        "Elimina una o mejora tu plan."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        image = PropertyImage.objects.create(
            property=property_obj,
            image=optimize_image(image_file),
            caption=request.data.get("caption", "")[:160],
            sort_order=property_obj.images.count(),
        )
        return Response(
            PropertyImageSerializer(image, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )

    @action(
        detail=True,
        methods=["delete"],
        url_path=r"images/(?P<image_id>[^/.]+)",
    )
    def delete_image(self, request, pk=None, image_id=None):
        property_obj = self.get_object()
        image = property_obj.images.filter(pk=image_id).first()
        if not image:
            return Response(
                {"detail": "Imagen no encontrada."}, status=status.HTTP_404_NOT_FOUND
            )
        image.image.delete(save=False)
        image.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(
        detail=True,
        methods=["post"],
        url_path=r"images/(?P<image_id>[^/.]+)/cover",
    )
    def set_cover(self, request, pk=None, image_id=None):
        property_obj = self.get_object()
        image = property_obj.images.filter(pk=image_id).first()
        if not image:
            return Response(
                {"detail": "Imagen no encontrada."}, status=status.HTTP_404_NOT_FOUND
            )
        property_obj.cover_image.name = image.image.name
        property_obj.save(update_fields=["cover_image", "updated_at"])
        return Response(self.get_serializer(property_obj).data)

    @action(detail=True, methods=["post"], url_path="images/reorder")
    def reorder_images(self, request, pk=None):
        property_obj = self.get_object()
        ids = request.data.get("ids", [])
        if not isinstance(ids, list):
            return Response(
                {"detail": "Envía una lista de ids."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        images = {str(img.id): img for img in property_obj.images.all()}
        for index, image_id in enumerate(ids):
            image = images.get(str(image_id))
            if image:
                image.sort_order = index
                image.save(update_fields=["sort_order"])
        return Response(
            PropertyImageSerializer(
                property_obj.images.all(), many=True, context={"request": request}
            ).data
        )


class AdminPropertyViewSet(viewsets.ReadOnlyModelViewSet):
    """Moderación de anuncios. Solo personal del SaaS."""

    permission_classes = [permissions.IsAdminUser]
    serializer_class = AdminPropertySerializer
    filterset_class = PropertyFilter
    search_fields = (
        "title",
        "description",
        "city",
        "owner__email",
        "owner__full_name",
    )
    ordering_fields = ("created_at", "price", "views_count")
    ordering = ("-created_at",)

    def get_queryset(self):
        return (
            Property.objects.alive()
            .select_related("owner", "owner__subscription__plan")
            .prefetch_related("images")
            .annotate(leads_count=Count("leads", distinct=True))
        )

    @action(detail=True, methods=["post"])
    def hide(self, request, pk=None):
        property_obj = self.get_object()
        property_obj.admin_hidden = True
        property_obj.admin_hidden_reason = str(
            request.data.get("reason", "")
        )[:255]
        property_obj.save(
            update_fields=["admin_hidden", "admin_hidden_reason", "updated_at"]
        )
        from apps.common.models import AuditLog, log_action

        log_action(
            actor=request.user,
            action=AuditLog.Action.HIDE_PROPERTY,
            target=property_obj,
            metadata={"reason": property_obj.admin_hidden_reason},
            ip_address=request.META.get("REMOTE_ADDR"),
        )
        return Response(self.get_serializer(property_obj).data)

    @action(detail=True, methods=["post"])
    def show(self, request, pk=None):
        property_obj = self.get_object()
        property_obj.admin_hidden = False
        property_obj.admin_hidden_reason = ""
        property_obj.save(
            update_fields=["admin_hidden", "admin_hidden_reason", "updated_at"]
        )
        from apps.common.models import AuditLog, log_action

        log_action(
            actor=request.user,
            action=AuditLog.Action.SHOW_PROPERTY,
            target=property_obj,
            ip_address=request.META.get("REMOTE_ADDR"),
        )
        return Response(self.get_serializer(property_obj).data)

    @action(detail=True, methods=["post"])
    def feature(self, request, pk=None):
        property_obj = self.get_object()
        property_obj.is_featured = bool(request.data.get("featured", True))
        property_obj.save(update_fields=["is_featured", "updated_at"])
        return Response(self.get_serializer(property_obj).data)
