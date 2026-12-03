from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminAuditLogViewSet,
    AdminOverviewView,
    AdminPlanViewSet,
    AdminSellerViewSet,
)

router = DefaultRouter()
router.register("admin/sellers", AdminSellerViewSet, basename="admin-seller")
router.register("admin/plans", AdminPlanViewSet, basename="admin-plan")
router.register("admin/audit", AdminAuditLogViewSet, basename="admin-audit")

urlpatterns = [
    path("admin/overview/", AdminOverviewView.as_view(), name="admin-overview"),
    path("", include(router.urls)),
]
