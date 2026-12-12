from django.contrib import admin
from .models import Destination, Inquiry, Service, SiteSettings, Stat, Testimonial

for m in (SiteSettings, Stat, Service, Destination, Testimonial, Inquiry):
    admin.site.register(m)
