from django.urls import path

from .views import MySubscriptionView, PlanListView

urlpatterns = [
    path("plans/", PlanListView.as_view(), name="plan-list"),
    path("my/subscription/", MySubscriptionView.as_view(), name="my-subscription"),
]
