from django.conf import settings
from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Plan
from .serializers import PlanSerializer, SubscriptionSerializer
from .services import get_effective_subscription


class PlanListView(generics.ListAPIView):
    """Planes comerciales visibles para vendedores."""

    permission_classes = [permissions.AllowAny]
    serializer_class = PlanSerializer
    pagination_class = None

    def get_queryset(self):
        return Plan.objects.filter(is_active=True)


class MySubscriptionView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        subscription = get_effective_subscription(request.user)
        return Response(
            {
                "subscription": (
                    SubscriptionSerializer(subscription).data if subscription else None
                ),
                "plans": PlanSerializer(
                    Plan.objects.filter(is_active=True), many=True
                ).data,
                "transfer_details": {
                    "method": "Transfermóvil",
                    "card_number": settings.BILLING_CARD_NUMBER,
                    "card_holder": settings.BILLING_CARD_HOLDER,
                    "contact_phone": settings.BILLING_CONTACT_PHONE,
                    "contact_email": settings.BILLING_CONTACT_EMAIL,
                },
            }
        )
