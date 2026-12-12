from django.conf import settings
from django.shortcuts import render


def home(request):
    # NOTE: no database here! The page is an empty shell; app.js fetches the content from /api/home/.
    return render(request, "website/index.html", {"API_BASE": settings.API_BASE_URL})
