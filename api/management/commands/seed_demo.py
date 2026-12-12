from django.core.management.base import BaseCommand
from api.models import Destination, Service, SiteSettings, Stat, Testimonial


class Command(BaseCommand):
    help = "Fill the database with sample content so the website isn't empty. Safe to run once."

    def handle(self, *args, **opts):
        s, _ = SiteSettings.objects.get_or_create(pk=1)
        s.institute_name = "Saraswatinagar Institute"
        s.tagline = "Tuition • Languages • Study Abroad"
        s.hero_title = "Strong grades today. A global future tomorrow."
        s.hero_subtitle = ("Expert tuition for Grades 1–12, IELTS, PTE, French & German coaching, and complete "
                           "guidance for studying in Japan and the UK — all under one roof.")
        s.about_title = "A place where students grow"
        s.about_text = ("Saraswatinagar Institute helps students from Grade 1 to Grade 12 build strong foundations "
                        "in every subject, with caring teachers and small, focused classes.\n\n"
                        "Beyond school, we prepare students for IELTS, PTE, French and German, and guide families "
                        "through every step of studying abroad — especially in Japan and the United Kingdom.")
        s.phone, s.email = "+977-01-0000000", "info@example.com"
        s.address, s.office_hours = "Saraswatinagar, Kathmandu, Nepal", "Sun–Fri, 7:00 AM – 7:00 PM"
        s.whatsapp_number = ""
        s.save()

        if not Stat.objects.exists():
            for i, (v, l) in enumerate([("1,500+", "Students taught"), ("15+", "Years of experience"),
                                        ("98%", "Pass rate"), ("300+", "Placed abroad")]):
                Stat.objects.create(value=v, label=l, order=i)

        if not Service.objects.exists():
            rows = [
                ("tuition", "Grade 1–5 Foundation", "Grade 1–5", "🧸", "Fun, activity-based learning in English, Maths, Science and Nepali to build confidence early."),
                ("tuition", "Grade 6–8 Core Subjects", "Grade 6–8", "📐", "Concept-focused classes that make every subject clear and prepare students for secondary level."),
                ("tuition", "Grade 9–10 Exam Prep", "Grade 9–10", "📝", "All subjects with regular tests, past-paper practice and doubt-clearing sessions."),
                ("tuition", "Grade 11–12 Streams", "Grade 11–12", "🔬", "Specialist teachers for Science, Management and Humanities with mock exams."),
                ("language", "IELTS Preparation", "Academic & General", "🎧", "Listening, Reading, Writing and Speaking practice with band-score focused feedback."),
                ("language", "PTE Academic", "Computer-based", "💻", "Real exam-style mock tests and proven templates for each PTE task type."),
                ("language", "French Language", "A1 – B2", "🥖", "Speak, read and write French from scratch with a friendly, structured course."),
                ("language", "German Language", "A1 – B2", "🥨", "Step-by-step German classes for study, work and migration pathways."),
            ]
            for i, (c, t, tag, ic, d) in enumerate(rows):
                Service.objects.create(category=c, title=t, tag=tag, icon=ic, description=d, order=i)

        if not Destination.objects.exists():
            Destination.objects.create(
                country="Japan", flag="🇯🇵", order=0,
                headline="Study in Japan",
                description="Japanese language schools, vocational colleges and universities — we guide you from first counselling to your arrival.",
                highlights="Japanese language classes\nSchool & course selection\nCOE & visa documentation\nPre-departure orientation")
            Destination.objects.create(
                country="United Kingdom", flag="🇬🇧", order=1,
                headline="Study in the UK",
                description="Top universities, clear pathways and honest advice on courses, costs and scholarships.",
                highlights="University & course shortlisting\nApplication & SOP support\nIELTS / PTE preparation\nVisa interview coaching")

        if not Testimonial.objects.exists():
            Testimonial.objects.create(name="Aarav S.", role="Grade 10 student", order=0,
                                       message="The teachers explain things until we truly understand. My Maths marks improved a lot.")
            Testimonial.objects.create(name="Sita K.", role="IELTS student, now in London", order=1,
                                       message="I scored Band 7.5 after two months. The speaking practice made all the difference.")
            Testimonial.objects.create(name="Rohan T.", role="Japan-bound student", order=2,
                                       message="From language classes to visa paperwork, they supported us at every step.")
        self.stdout.write(self.style.SUCCESS("Demo content created."))
