from django.urls import path

from .views import (
    AdminLeadViewSet,
    MyLeadViewSet,
)
from rest_framework.routers import DefaultRouter

router = DefaultRouter()
router.register("my/leads", MyLeadViewSet, basename="my-lead")
router.register("admin/leads", AdminLeadViewSet, basename="admin-lead")

urlpatterns = router.urls
