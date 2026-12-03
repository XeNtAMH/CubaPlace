from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminPropertyViewSet,
    MyDashboardView,
    MyPropertyViewSet,
    PublicLocationsView,
    PublicPropertyViewSet,
    PublicStatsView,
)

router = DefaultRouter()
router.register("properties", PublicPropertyViewSet, basename="property")
router.register("my/properties", MyPropertyViewSet, basename="my-property")
router.register("admin/properties", AdminPropertyViewSet, basename="admin-property")

urlpatterns = [
    path("locations/", PublicLocationsView.as_view(), name="public-locations"),
    path("stats/", PublicStatsView.as_view(), name="public-stats"),
    path("my/dashboard/", MyDashboardView.as_view(), name="my-dashboard"),
    path("", include(router.urls)),
]
