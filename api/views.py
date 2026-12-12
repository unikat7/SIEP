from django.contrib.auth import authenticate
from rest_framework import permissions, status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import Destination, Inquiry, Service, SiteSettings, Stat, Testimonial
from .serializers import (DestinationSerializer, InquiryCreateSerializer, InquirySerializer, ServiceSerializer,
                          SiteSettingsSerializer, StatSerializer, TestimonialSerializer)


def get_site_settings():
    obj, _ = SiteSettings.objects.get_or_create(pk=1)
    return obj


# ---------------------------------------------------------------------------
# Public + CMS CRUD endpoints
# ---------------------------------------------------------------------------
class ContentViewSet(viewsets.ModelViewSet):
    """
    One class gives us: list, retrieve, create, update, partial_update, delete.
      GET    /api/services/      -> anyone   (only is_active=True items)
      POST   /api/services/      -> admin token required
      PATCH  /api/services/5/    -> admin token required
      DELETE /api/services/5/    -> admin token required
    Admins (CMS) also see hidden items so they can switch them back on.
    """
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        qs = super().get_queryset()
        if self.request.user and self.request.user.is_staff:
            return qs
        return qs.filter(is_active=True)


class StatViewSet(ContentViewSet):
    queryset = Stat.objects.all()
    serializer_class = StatSerializer


class ServiceViewSet(ContentViewSet):
    queryset = Service.objects.all()
    serializer_class = ServiceSerializer


class DestinationViewSet(ContentViewSet):
    queryset = Destination.objects.all()
    serializer_class = DestinationSerializer


class TestimonialViewSet(ContentViewSet):
    queryset = Testimonial.objects.all()
    serializer_class = TestimonialSerializer


class InquiryViewSet(viewsets.ModelViewSet):
    """Visitors may only POST (create). Everything else is admin-only."""
    queryset = Inquiry.objects.all()

    def get_permissions(self):
        if self.action == "create":
            return [permissions.AllowAny()]
        return [permissions.IsAdminUser()]

    def get_serializer_class(self):
        return InquiryCreateSerializer if self.action == "create" else InquirySerializer

    def get_throttles(self):
        if self.action == "create":
            self.throttle_scope = "inquiry"
            return [ScopedRateThrottle()]
        return []


class SiteSettingsView(APIView):
    """GET (public) / PATCH (admin) for the single SiteSettings row."""
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get(self, request):
        return Response(SiteSettingsSerializer(get_site_settings(), context={"request": request}).data)

    def _save(self, request):
        ser = SiteSettingsSerializer(get_site_settings(), data=request.data, partial=True, context={"request": request})
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(ser.data)

    put = patch = _save


class HomeView(APIView):
    """
    ONE request that returns everything the homepage needs.
    Fewer requests = faster page. The frontend calls only this.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        ctx = {"request": request}
        return Response({
            "settings": SiteSettingsSerializer(get_site_settings(), context=ctx).data,
            "stats": StatSerializer(Stat.objects.filter(is_active=True), many=True).data,
            "services": ServiceSerializer(Service.objects.filter(is_active=True), many=True).data,
            "destinations": DestinationSerializer(Destination.objects.filter(is_active=True), many=True, context=ctx).data,
            "testimonials": TestimonialSerializer(Testimonial.objects.filter(is_active=True), many=True, context=ctx).data,
        })


# ---------------------------------------------------------------------------
# Auth + dashboard (CMS only)
# ---------------------------------------------------------------------------
class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        user = authenticate(username=request.data.get("username"), password=request.data.get("password"))
        if not user or not user.is_staff:
            return Response({"detail": "Wrong username/password, or this account is not allowed to use the CMS."},
                            status=status.HTTP_400_BAD_REQUEST)
        token, _ = Token.objects.get_or_create(user=user)
        return Response({"token": token.key, "username": user.username})


class LogoutView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        return Response({"username": request.user.username})


class DashboardView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        return Response({
            "services": Service.objects.count(),
            "destinations": Destination.objects.count(),
            "testimonials": Testimonial.objects.count(),
            "inquiries": Inquiry.objects.count(),
            "unread_inquiries": Inquiry.objects.filter(is_read=False).count(),
        })
