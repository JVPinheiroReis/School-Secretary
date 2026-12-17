import os

from django.conf import settings
from django.core.management.base import BaseCommand

from users.models import User

DEFAULT_ROOT_EMAIL = "root@colegioexemplo.edu.br"
DEFAULT_ROOT_NAME = "Root"
DEFAULT_ROOT_PASSWORD = "root123"


class Command(BaseCommand):
    help = "Ensure the default local development root superuser exists (idempotent)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--force",
            action="store_true",
            help="Allow creating the default root user even when DEBUG is False.",
        )

    def handle(self, *args, **options):
        if not settings.DEBUG and not options["force"]:
            self.stdout.write(
                self.style.WARNING(
                    "Skipping default root user creation because DEBUG is False."
                )
            )
            return

        email = (os.getenv("DEV_ROOT_EMAIL") or DEFAULT_ROOT_EMAIL).strip().lower()
        name = (os.getenv("DEV_ROOT_NAME") or DEFAULT_ROOT_NAME).strip()
        password = os.getenv("DEV_ROOT_PASSWORD") or DEFAULT_ROOT_PASSWORD

        if User.objects.filter(email=email).exists():
            self.stdout.write(f"Default root user '{email}' already exists.")
            return

        User.objects.create_superuser(
            email=email,
            password=password,
            name=name,
        )
        self.stdout.write(
            self.style.SUCCESS(f"Default root user '{email}' created successfully.")
        )
