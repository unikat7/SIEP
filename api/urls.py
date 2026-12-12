from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register("stats", views.StatViewSet)
router.register("services", views.ServiceViewSet)
router.register("destinations", views.DestinationViewSet)
router.register("testimonials", views.TestimonialViewSet)
router.register("inquiries", views.InquiryViewSet)

urlpatterns = [
    path("home/", views.HomeView.as_view()),
    path("settings/", views.SiteSettingsView.as_view()),
    path("auth/login/", views.LoginView.as_view()),
    path("auth/logout/", views.LogoutView.as_view()),
    path("auth/me/", views.MeView.as_view()),
    path("dashboard/", views.DashboardView.as_view()),
    path("", include(router.urls)),
]
