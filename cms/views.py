from django.conf import settings
from django.shortcuts import render


def login_page(request):
    return render(request, "cms/login.html", {"API_BASE": settings.API_BASE_URL})


def dashboard(request):
    # Again: just an HTML shell. cms.js checks for a token and loads data from /api/.
    return render(request, "cms/dashboard.html", {
        "API_BASE": settings.API_BASE_URL,
        "WEBSITE_URL": settings.WEBSITE_URL,
    })
