import logging
import time
from datetime import datetime

from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Periodically logs the current timestamp with a monitoring message."

    def handle(self, *args, **options):
        self.stdout.write(self.style.SUCCESS("Monitoring started."))
        while True:
            timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            msg = f"[{timestamp}] monitoring..."
            print(msg)
            logging.info(msg)
            time.sleep(10)
