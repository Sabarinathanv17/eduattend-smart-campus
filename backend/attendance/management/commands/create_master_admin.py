from django.core.management.base import BaseCommand
from django.contrib.auth.hashers import make_password
from attendance.models import Admin


class Command(BaseCommand):
    help = "Create or update the master EduAttend administrator."

    def add_arguments(self, parser):
        parser.add_argument("--name", default="Master Admin")
        parser.add_argument("--email", default="admin@gtpc.edu")
        parser.add_argument("--password", default="Admin@12345")

    def handle(self, *args, **options):
        email = options["email"].strip().lower()
        admin, created = Admin.objects.get_or_create(
            email=email,
            defaults={
                "name": options["name"],
                "role": "admin",
                "password": make_password(options["password"]),
            },
        )
        if not created:
            admin.name = options["name"]
            admin.role = "admin"
            admin.password = make_password(options["password"])
            admin.save(update_fields=["name", "role", "password"])
        self.stdout.write(self.style.SUCCESS(
            f"Master admin ready: {admin.email} / {options['password']}"
        ))
