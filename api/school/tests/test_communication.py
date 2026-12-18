from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase
from school.models import (
    AgendaItem,
    Event,
    Group,
    Lesson,
    Notification,
    Professor,
    Subject,
)
from students.models import Guardian, Presence, Student, Warning

User = get_user_model()


class CommunicationAndSubmissionsTest(APITestCase):
    def setUp(self):
        self.staff = User.objects.create_user(
            email="comm_staff@example.com",
            password="password123",
            name="Comm Staff",
            role=User.Role.STAFF,
        )
        self.prof_user = User.objects.create_user(
            email="comm_prof@example.com",
            password="password123",
            name="Comm Prof",
            role=User.Role.PROFESSOR,
        )
        self.student_user = User.objects.create_user(
            email="comm_student@example.com",
            password="password123",
            name="Comm Student",
            role=User.Role.STUDENT,
        )
        self.guardian_user = User.objects.create_user(
            email="comm_guardian@example.com",
            password="password123",
            name="Comm Guardian",
            role=User.Role.GUARDIAN,
        )
        self.subject = Subject.objects.create(short_name="PORT", full_name="Português")
        self.group = Group.objects.create(short_name="9A", full_name="9º Ano A")
        self.professor = Professor.objects.create(
            user=self.prof_user,
            full_name="Comm Prof",
            phone_number="(11) 98765-4321",
            cpf="11144477735",
            birthday="1980-01-01",
            address="01310100",
            subject=self.subject,
        )
        Lesson.objects.create(
            group=self.group, professor=self.professor, subject=self.subject, day=1, time=1
        )
        self.student = Student.objects.create(
            user=self.student_user,
            full_name="Aluno Comm",
            registration_number="COM001",
            phone_number="(11) 97654-3210",
            cpf="52998224725",
            birthday="2010-01-01",
            address="01310200",
            group=self.group,
        )
        self.guardian = Guardian.objects.create(
            user=self.guardian_user,
            full_name="Resp Comm",
            student=self.student,
            phone_number="(11) 99123-4567",
            cpf="39053344705",
            birthday="1980-01-01",
            address="01310200",
        )

    def test_assignment_submission_and_grading(self):
        item = AgendaItem.objects.create(
            title="Redação",
            subject=self.subject,
            category="ASSIGNMENT",
            date=timezone.localdate() + timedelta(days=3),
            external_link="https://example.com/enunciado.pdf",
        )
        # Guardian was automatically notified via signal
        self.assertTrue(
            Notification.objects.filter(
                recipient=self.guardian_user, title__icontains="Redação"
            ).exists()
        )

        # Student submits assignment
        self.client.force_authenticate(user=self.student_user)
        sub_res = self.client.post(
            "/school/submissions/",
            {"agenda_item": item.id, "link": "https://example.com/meu-trabalho", "notes": "Pronto"},
            format="json",
        )
        self.assertEqual(sub_res.status_code, status.HTTP_201_CREATED)
        sub_id = sub_res.data["id"]

        # Professor grades submission
        self.client.force_authenticate(user=self.prof_user)
        grade_res = self.client.patch(
            f"/school/submissions/{sub_id}/",
            {"score": 9.5, "feedback": "Ótimo texto"},
            format="json",
        )
        self.assertEqual(grade_res.status_code, status.HTTP_200_OK)
        self.assertEqual(grade_res.data["status"], "GRADED")
        self.assertEqual(grade_res.data["score"], 9.5)

    def test_event_register_participants_and_unregister(self):
        event = Event.objects.create(
            title="Olimpíada",
            start_date=timezone.localdate() + timedelta(days=5),
            end_date=timezone.localdate() + timedelta(days=5),
            allow_registration=True,
            max_participants=10,
        )
        self.client.force_authenticate(user=self.student_user)
        self.assertEqual(
            self.client.post(f"/school/events/{event.id}/register/").status_code,
            status.HTTP_201_CREATED,
        )

        self.client.force_authenticate(user=self.staff)
        part_res = self.client.get(f"/school/events/{event.id}/participants/")
        self.assertEqual(part_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(part_res.data), 1)
        self.assertEqual(part_res.data[0]["student_name"], "Aluno Comm")

        self.client.force_authenticate(user=self.student_user)
        self.assertEqual(
            self.client.post(f"/school/events/{event.id}/unregister/").status_code,
            status.HTTP_200_OK,
        )

    def test_manual_broadcast_read_receipts_preferences_and_scheduler(self):
        # Update preferences for guardian
        self.client.force_authenticate(user=self.guardian_user)
        pref_res = self.client.patch(
            "/school/notifications/preferences/",
            {"whatsapp_enabled": True, "whatsapp_number": "(11) 99999-0000"},
            format="json",
        )
        self.assertEqual(pref_res.status_code, status.HTTP_200_OK)
        self.assertTrue(pref_res.data["whatsapp_enabled"])

        # Staff sends broadcast to all guardians
        self.client.force_authenticate(user=self.staff)
        send_res = self.client.post(
            "/school/notifications/send/",
            {
                "target": "ALL_GUARDIANS",
                "title": "Reunião Geral",
                "message": "Confirmem leitura.",
                "requires_confirmation": True,
            },
            format="json",
        )
        self.assertEqual(send_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(send_res.data["sent_count"], 1)

        # Guardian marks as read -> sets read_at
        notif = Notification.objects.get(
            recipient=self.guardian_user, batch_key=send_res.data["batch_key"]
        )
        self.assertIn("WHATSAPP", notif.channels)
        self.client.force_authenticate(user=self.guardian_user)
        mark_res = self.client.post(f"/school/notifications/{notif.id}/mark-read/")
        self.assertEqual(mark_res.status_code, status.HTTP_200_OK)
        self.assertIsNotNone(mark_res.data["read_at"])

        # Staff checks read receipts
        self.client.force_authenticate(user=self.staff)
        receipts = self.client.get("/school/notifications/read-receipts/")
        self.assertEqual(receipts.status_code, status.HTTP_200_OK)
        self.assertEqual(receipts.data[0]["read_count"], 1)

        # Warning triggers automatic notification to guardian
        Warning.objects.create(student=self.student, reason="Indisciplina")
        self.assertTrue(
            Notification.objects.filter(
                recipient=self.guardian_user, notification_type="WARNING"
            ).exists()
        )

        # Excessive absence (>25%) triggers automatic alert to staff
        today = timezone.localdate()
        for offset, present in [(0, False), (1, False), (2, True), (3, True)]:
            Presence.objects.create(
                student=self.student, date=today - timedelta(days=offset), presence=present
            )
        self.assertTrue(
            Notification.objects.filter(
                recipient=self.staff, notification_type="ABSENCE"
            ).exists()
        )

        # Scheduler runs cleanly in --once mode
        call_command("run_alert_scheduler", once=True)
