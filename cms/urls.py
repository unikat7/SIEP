from django.urls import path
from . import views

urlpatterns = [
    path("", views.dashboard, name="cms-dashboard"),
    path("login/", views.login_page, name="cms-login"),
]
