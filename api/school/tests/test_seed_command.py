from io import StringIO

from django.core.management import call_command
from django.test import TestCase, override_settings

from resources.models import Resource
from school.models import AgendaItem, Event, Group, Lesson, Notification, Subject
from students.models import Grade, Student
from users.models import User


class SeedDevDataCommandTest(TestCase):
    @override_settings(DEBUG=True)
    def test_seeds_school_data_idempotently_in_debug_mode(self):
        out = StringIO()
        call_command("seed_dev_data", stdout=out)

        self.assertIn("seeded successfully", out.getvalue())
        self.assertGreaterEqual(Group.objects.count(), 3)
        self.assertGreaterEqual(Subject.objects.count(), 6)
        self.assertGreaterEqual(Event.objects.count(), 3)
        self.assertGreaterEqual(AgendaItem.objects.count(), 4)
        self.assertGreaterEqual(Resource.objects.count(), 4)
        self.assertGreaterEqual(Lesson.objects.count(), 30)
        self.assertTrue(Student.objects.filter(registration_number="202601").exists())
        self.assertGreaterEqual(Grade.objects.count(), 16)
        self.assertGreaterEqual(Notification.objects.count(), 3)
        self.assertTrue(User.objects.filter(email="aluno@colegioexemplo.edu.br").exists())

        counts_before = (
            Group.objects.count(),
            Subject.objects.count(),
            Event.objects.count(),
            Lesson.objects.count(),
        )
        call_command("seed_dev_data", stdout=StringIO())
        counts_after = (
            Group.objects.count(),
            Subject.objects.count(),
            Event.objects.count(),
            Lesson.objects.count(),
        )
        self.assertEqual(counts_before, counts_after)

    @override_settings(DEBUG=False)
    def test_skips_when_debug_is_false(self):
        out = StringIO()
        call_command("seed_dev_data", stdout=out)

        self.assertIn("DEBUG is False", out.getvalue())
        self.assertEqual(Group.objects.count(), 0)
        self.assertEqual(Event.objects.count(), 0)
