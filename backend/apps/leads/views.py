from django.db.models import Count
from rest_framework import mixins, permissions, viewsets

from .models import Lead
from .serializers import LeadSerializer


class MyLeadViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    """Bandeja de contactos del vendedor. Solo puede editar estado y notas."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = LeadSerializer
    search_fields = ("name", "email", "phone", "property__title")
    ordering_fields = ("created_at",)
    ordering = ("-created_at",)

    def get_queryset(self):
        return (
            Lead.objects.filter(seller=self.request.user)
            .select_related("property")
            .all()
        )


class AdminLeadViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [permissions.IsAdminUser]
    serializer_class = LeadSerializer
    search_fields = ("name", "email", "phone", "property__title", "seller__email")
    ordering_fields = ("created_at",)
    ordering = ("-created_at",)

    def get_queryset(self):
        queryset = Lead.objects.select_related("property", "seller").all()
        status_param = self.request.query_params.get("status")
        if status_param:
            queryset = queryset.filter(status=status_param)
        return queryset
