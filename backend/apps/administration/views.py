from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.billing.models import Plan, Subscription
from apps.billing.serializers import PlanSerializer, SubscriptionSerializer
from apps.billing.services import (
    activate_subscription,
    get_default_plan,
    suspend_subscription,
)
from apps.common.models import AuditLog, log_action
from apps.leads.models import Lead
from apps.leads.serializers import LeadSerializer
from apps.properties.models import Property
from .serializers import AdminAuditLogSerializer, AdminSellerSerializer

User = get_user_model()


def seller_queryset():
    return (
        User.objects.filter(is_staff=False)
        .select_related("subscription__plan")
        .annotate(
            properties_total=Count(
                "properties",
                filter=Q(properties__deleted_at__isnull=True),
                distinct=True,
            ),
            properties_published=Count(
                "properties",
                filter=Q(
                    properties__deleted_at__isnull=True,
                    properties__status=Property.Status.PUBLISHED,
                    properties__admin_hidden=False,
                ),
                distinct=True,
            ),
            leads_total=Count("leads", distinct=True),
        )
    )


class AdminOverviewView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        today = timezone.localdate()
        week_ahead = today + timedelta(days=7)
        sellers = User.objects.filter(is_staff=False)
        subscriptions = Subscription.objects.all()
        properties = Property.objects.alive()
        public = Property.objects.public()

        active_subs = subscriptions.filter(
            status__in=[Subscription.Status.ACTIVE, Subscription.Status.TRIALING],
            current_period_end__gte=today,
        ).count()
        attention = (
            sellers.filter(
                Q(subscription__isnull=True)
                | Q(subscription__status__in=[
                    Subscription.Status.EXPIRED,
                    Subscription.Status.SUSPENDED,
                    Subscription.Status.PAST_DUE,
                    Subscription.Status.CANCELED,
                ])
                | Q(subscription__current_period_end__lt=today)
            )
            .distinct()
            .count()
        )
        expiring_soon = subscriptions.filter(
            status__in=[Subscription.Status.ACTIVE, Subscription.Status.TRIALING],
            current_period_end__gte=today,
            current_period_end__lte=week_ahead,
        ).count()

        recent_sellers = seller_queryset().order_by("-created_at")[:5]
        recent_leads = Lead.objects.select_related("property", "seller")[:5]

        return Response(
            {
                "sellers": {
                    "total": sellers.count(),
                    "active_subscriptions": active_subs,
                    "needs_attention": attention,
                    "expiring_soon": expiring_soon,
                    "trialing": subscriptions.filter(
                        status=Subscription.Status.TRIALING,
                        current_period_end__gte=today,
                    ).count(),
                },
                "properties": {
                    "total": properties.count(),
                    "public": public.count(),
                    "draft": properties.filter(status=Property.Status.DRAFT).count(),
                    "hidden_moderation": properties.filter(admin_hidden=True).count(),
                    "hidden_subscription": properties.filter(
                        status=Property.Status.PUBLISHED, admin_hidden=False
                    )
                    .exclude(pk__in=public.values("pk"))
                    .count(),
                },
                "leads": {
                    "total": Lead.objects.count(),
                    "new": Lead.objects.filter(status=Lead.Status.NEW).count(),
                },
                "recent_sellers": AdminSellerSerializer(
                    recent_sellers, many=True, context={"request": request}
                ).data,
                "recent_leads": LeadSerializer(recent_leads, many=True).data,
            }
        )


class AdminSellerViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [permissions.IsAdminUser]
    serializer_class = AdminSellerSerializer
    search_fields = ("email", "full_name", "phone", "whatsapp")
    ordering_fields = ("created_at", "email", "full_name")
    ordering = ("-created_at",)

    def get_queryset(self):
        queryset = seller_queryset()
        status_filter = self.request.query_params.get("subscription_status")
        today = timezone.localdate()

        if status_filter == "active":
            queryset = queryset.filter(
                subscription__status__in=[
                    Subscription.Status.ACTIVE,
                    Subscription.Status.TRIALING,
                ],
                subscription__current_period_end__gte=today,
            )
        elif status_filter == "attention":
            queryset = queryset.filter(
                Q(subscription__isnull=True)
                | Q(subscription__status__in=[
                    Subscription.Status.EXPIRED,
                    Subscription.Status.SUSPENDED,
                    Subscription.Status.PAST_DUE,
                    Subscription.Status.CANCELED,
                ])
                | Q(subscription__current_period_end__lt=today)
            ).distinct()
        elif status_filter:
            queryset = queryset.filter(subscription__status=status_filter)

        if self.request.query_params.get("verified") in {"true", "false"}:
            queryset = queryset.filter(
                is_verified=self.request.query_params["verified"] == "true"
            )
        return queryset

    def _get_subscription(self, seller):
        subscription = getattr(seller, "subscription", None)
        if subscription:
            return subscription
        plan = get_default_plan()
        if not plan:
            return None
        today = timezone.localdate()
        return Subscription.objects.create(
            seller=seller,
            plan=plan,
            status=Subscription.Status.EXPIRED,
            started_at=today,
            current_period_start=today,
            current_period_end=today,
        )

    @action(detail=True, methods=["post"])
    def suspend(self, request, pk=None):
        seller = self.get_object()
        subscription = getattr(seller, "subscription", None)
        if not subscription:
            return Response(
                {"detail": "El vendedor no tiene una suscripción."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        reason = str(request.data.get("reason", "")).strip()
        suspend_subscription(subscription, reason=reason)
        log_action(
            actor=request.user,
            action=AuditLog.Action.SUSPEND_SELLER,
            target=seller,
            metadata={"reason": reason},
            ip_address=request.META.get("REMOTE_ADDR"),
        )
        return Response(self.get_serializer(seller).data)

    @action(detail=True, methods=["post"])
    def activate(self, request, pk=None):
        seller = self.get_object()
        subscription = self._get_subscription(seller)
        if not subscription:
            return Response(
                {"detail": "No hay planes configurados."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        plan_id = request.data.get("plan")
        plan = Plan.objects.filter(pk=plan_id, is_active=True).first()
        if not plan:
            return Response(
                {"detail": "Selecciona un plan válido para activar la cuenta."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        activate_subscription(
            subscription,
            plan=plan,
            activated_by=request.user,
            notes=str(request.data.get("notes", "")).strip(),
        )
        log_action(
            actor=request.user,
            action=AuditLog.Action.ACTIVATE_SELLER,
            target=seller,
            metadata={
                "plan": plan.slug,
                "plan_name": plan.name,
                "current_period_end": subscription.current_period_end.isoformat(),
            },
            ip_address=request.META.get("REMOTE_ADDR"),
        )
        return Response(
            {
                "seller": self.get_serializer(seller).data,
                "subscription": SubscriptionSerializer(subscription).data,
            }
        )

    @action(detail=True, methods=["post"])
    def verify(self, request, pk=None):
        seller = self.get_object()
        seller.is_verified = bool(request.data.get("verified", True))
        seller.save(update_fields=["is_verified"])
        log_action(
            actor=request.user,
            action=AuditLog.Action.VERIFY_SELLER,
            target=seller,
            metadata={"verified": seller.is_verified},
            ip_address=request.META.get("REMOTE_ADDR"),
        )
        return Response(self.get_serializer(seller).data)

    @action(detail=True, methods=["post"], url_path="notes")
    def notes(self, request, pk=None):
        seller = self.get_object()
        seller.admin_notes = str(request.data.get("admin_notes", "")).strip()
        seller.save(update_fields=["admin_notes"])
        log_action(
            actor=request.user,
            action=AuditLog.Action.UPDATE_NOTES,
            target=seller,
            metadata={"has_notes": bool(seller.admin_notes)},
            ip_address=request.META.get("REMOTE_ADDR"),
        )
        return Response(self.get_serializer(seller).data)

    @action(detail=True, methods=["post"], url_path="set-plan")
    def set_plan(self, request, pk=None):
        seller = self.get_object()
        subscription = getattr(seller, "subscription", None)
        plan_id = request.data.get("plan")
        plan = Plan.objects.filter(pk=plan_id, is_active=True).first()
        if not subscription:
            return Response(
                {
                    "detail": (
                        "El vendedor no tiene una suscripción. Usa «Activar» "
                        "para asignarle un plan y comenzar el periodo."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not plan:
            return Response(
                {"detail": "Selecciona un plan válido."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        previous_plan = subscription.plan
        subscription.plan = plan
        # Solo cambia el plan: se conservan las fechas y los días restantes.
        subscription.save(update_fields=["plan", "updated_at"])
        log_action(
            actor=request.user,
            action=AuditLog.Action.CHANGE_PLAN,
            target=seller,
            metadata={
                "change": "plan",
                "previous_plan": previous_plan.slug,
                "plan": plan.slug,
                "plan_name": plan.name,
                "current_period_end": (
                    subscription.current_period_end.isoformat()
                    if subscription.current_period_end
                    else None
                ),
            },
            ip_address=request.META.get("REMOTE_ADDR"),
        )
        return Response(
            {
                "seller": self.get_serializer(seller).data,
                "subscription": SubscriptionSerializer(subscription).data,
            }
        )


class AdminPlanViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAdminUser]
    serializer_class = PlanSerializer
    queryset = Plan.objects.all()
    pagination_class = None
    search_fields = ("name", "slug")
    ordering = ("sort_order", "price")


class AdminAuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [permissions.IsAdminUser]
    serializer_class = AdminAuditLogSerializer
    ordering = ("-created_at",)

    def get_queryset(self):
        return AuditLog.objects.select_related("actor").all()
