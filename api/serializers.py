from rest_framework import serializers
from .models import Destination, Inquiry, Service, SiteSettings, Stat, Testimonial


class SiteSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteSettings
        fields = "__all__"


class StatSerializer(serializers.ModelSerializer):
    class Meta:
        model = Stat
        fields = "__all__"


class ServiceSerializer(serializers.ModelSerializer):
    category_label = serializers.CharField(source="get_category_display", read_only=True)

    class Meta:
        model = Service
        fields = "__all__"


class DestinationSerializer(serializers.ModelSerializer):
    highlights_list = serializers.SerializerMethodField()

    class Meta:
        model = Destination
        fields = "__all__"

    def get_highlights_list(self, obj):
        return [line.strip() for line in obj.highlights.splitlines() if line.strip()]


class TestimonialSerializer(serializers.ModelSerializer):
    class Meta:
        model = Testimonial
        fields = "__all__"

    def validate_rating(self, value):
        if not 1 <= value <= 5:
            raise serializers.ValidationError("Rating must be between 1 and 5.")
        return value


class InquirySerializer(serializers.ModelSerializer):
    """Used by the CMS (full access)."""
    class Meta:
        model = Inquiry
        fields = "__all__"


class InquiryCreateSerializer(serializers.ModelSerializer):
    """Used by the PUBLIC contact form: visitors can only send these fields."""
    class Meta:
        model = Inquiry
        fields = ["name", "phone", "email", "interest", "message"]

    def validate(self, data):
        if not data.get("phone") and not data.get("email"):
            raise serializers.ValidationError("Please give us a phone number or an email so we can reach you.")
        return data
