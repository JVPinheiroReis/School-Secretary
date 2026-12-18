import time

from django.core.management import call_command
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Run recurring academic alert checks (excessive absences >25%, low grades, overdue tuition)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--interval",
            type=int,
            default=3600,
            help="Interval in seconds between alert runs (default: 3600).",
        )
        parser.add_argument(
            "--once",
            action="store_true",
            help="Execute a single alert dispatch pass and exit.",
        )
        parser.add_argument(
            "--max-runs",
            type=int,
            default=0,
            help="Stop after N runs (0 means run indefinitely until interrupted).",
        )

    def handle(self, *args, **options):
        interval = max(1, options["interval"])
        run_once = options["once"]
        max_runs = options["max_runs"]

        runs = 0
        while True:
            runs += 1
            self.stdout.write(f"[alert-scheduler] Starting pass #{runs}...")
            call_command("send_notifications", stdout=self.stdout)
            if run_once or (max_runs and runs >= max_runs):
                break
            time.sleep(interval)

        self.stdout.write(self.style.SUCCESS(f"[alert-scheduler] Completed {runs} pass(es)."))
