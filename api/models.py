from django.db import models


class SiteSettings(models.Model):
    """Single row (pk=1). Holds every piece of editable text on the homepage."""
    institute_name = models.CharField(max_length=120, default="Saraswatinagar Institute")
    tagline = models.CharField(max_length=200, default="Tuition, Languages & Study Abroad")
    hero_title = models.CharField(max_length=200, default="Learn better. Aim higher. Go further.")
    hero_subtitle = models.TextField(blank=True)
    hero_image = models.ImageField(upload_to="hero/", blank=True, null=True)
    about_title = models.CharField(max_length=200, default="About our institute")
    about_text = models.TextField(blank=True, help_text="Separate paragraphs with a blank line.")
    phone = models.CharField(max_length=40, blank=True)
    whatsapp_number = models.CharField(max_length=20, blank=True, help_text="Digits only, with country code. e.g. 97798XXXXXXXX")
    email = models.EmailField(blank=True)
    address = models.CharField(max_length=255, blank=True)
    office_hours = models.CharField(max_length=200, blank=True)
    facebook_url = models.URLField(blank=True)
    instagram_url = models.URLField(blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Site settings"

    def __str__(self):
        return self.institute_name


class Stat(models.Model):
    value = models.CharField(max_length=20, help_text='e.g. "1,500+"')
    label = models.CharField(max_length=60)
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return f"{self.value} {self.label}"


class Service(models.Model):
    TUITION, LANGUAGE = "tuition", "language"
    CATEGORY_CHOICES = [(TUITION, "Academic Tuition"), (LANGUAGE, "Language & Test Prep")]

    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default=TUITION)
    title = models.CharField(max_length=120)
    tag = models.CharField(max_length=60, blank=True, help_text='Small badge, e.g. "Grade 1–5" or "Band 7+"')
    icon = models.CharField(max_length=8, blank=True, default="📘", help_text="One emoji")
    description = models.TextField(blank=True)
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["category", "order", "id"]

    def __str__(self):
        return self.title


class Destination(models.Model):
    country = models.CharField(max_length=60)
    flag = models.CharField(max_length=8, blank=True, help_text="Flag emoji")
    headline = models.CharField(max_length=160, blank=True)
    description = models.TextField(blank=True)
    highlights = models.TextField(blank=True, help_text="One highlight per line")
    image = models.ImageField(upload_to="destinations/", blank=True, null=True)
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.country


class Testimonial(models.Model):
    name = models.CharField(max_length=100)
    role = models.CharField(max_length=120, blank=True, help_text='e.g. "IELTS student, now in London"')
    message = models.TextField()
    rating = models.PositiveSmallIntegerField(default=5)
    photo = models.ImageField(upload_to="testimonials/", blank=True, null=True)
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "-id"]

    def __str__(self):
        return self.name


class Inquiry(models.Model):
    """Messages sent from the public contact form."""
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=40, blank=True)
    email = models.EmailField(blank=True)
    interest = models.CharField(max_length=120, blank=True)
    message = models.TextField(blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name_plural = "Inquiries"

    def __str__(self):
        return f"{self.name} ({self.created_at:%Y-%m-%d})"
