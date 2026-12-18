from datetime import timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase
from school.models import Group
from students.models import Guardian, Presence, Student

User = get_user_model()


class SchoolOperationsExtrasTest(APITestCase):
    def setUp(self):
        self.staff = User.objects.create_user(
            email="op_staff@example.com",
            password="password123",
            name="Op Staff",
            role=User.Role.STAFF,
        )
        self.prof_user = User.objects.create_user(
            email="op_prof@example.com",
            password="password123",
            name="Op Prof",
            role=User.Role.PROFESSOR,
        )
        self.student_user = User.objects.create_user(
            email="op_student@example.com",
            password="password123",
            name="Op Student",
            role=User.Role.STUDENT,
        )
        self.guardian_user = User.objects.create_user(
            email="op_guardian@example.com",
            password="password123",
            name="Op Guardian",
            role=User.Role.GUARDIAN,
        )
        self.group = Group.objects.create(short_name="9B", full_name="9º Ano B")
        self.student = Student.objects.create(
            user=self.student_user,
            full_name="Aluno Operacional",
            registration_number="OP001",
            phone_number="(11) 97654-3210",
            cpf="52998224725",
            birthday="2010-01-01",
            address="01310200",
            group=self.group,
        )
        self.guardian = Guardian.objects.create(
            user=self.guardian_user,
            full_name="Resp Operacional",
            student=self.student,
            phone_number="(11) 99123-4567",
            cpf="39053344705",
            birthday="1980-01-01",
            address="01310200",
        )

    def test_absence_justification_submission_and_approval_excuses_absence(self):
        today = timezone.localdate()
        Presence.objects.create(student=self.student, date=today, presence=False)

        self.client.force_authenticate(user=self.guardian_user)
        res = self.client.post(
            "/students/absence-justifications/",
            {"student": self.student.id, "date": today.isoformat(), "reason": "Consulta médica"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        just_id = res.data["id"]

        self.client.force_authenticate(user=self.staff)
        appr = self.client.post(
            f"/students/absence-justifications/{just_id}/approve/",
            {"review_notes": "Atestado validado"},
            format="json",
        )
        self.assertEqual(appr.status_code, status.HTTP_200_OK)
        self.assertEqual(appr.data["status"], "APPROVED")
        self.assertTrue(
            Presence.objects.get(student=self.student, date=today).presence
        )

    def test_official_declaration_pdf_and_public_verify(self):
        self.client.force_authenticate(user=self.student_user)
        issue = self.client.post(
            "/students/declarations/",
            {"student": self.student.id, "declaration_type": "ENROLLMENT"},
            format="json",
        )
        self.assertEqual(issue.status_code, status.HTTP_201_CREATED)
        decl_id = issue.data["id"]
        vhash = issue.data["verification_hash"]

        pdf = self.client.get(f"/students/declarations/{decl_id}/download/")
        self.assertEqual(pdf.status_code, status.HTTP_200_OK)
        self.assertEqual(pdf["Content-Type"], "application/pdf")

        # Public verification without authentication
        self.client.force_authenticate(user=None)
        verify = self.client.get(f"/students/declarations/verify/{vhash}/")
        self.assertEqual(verify.status_code, status.HTTP_200_OK)
        self.assertTrue(verify.data["valid"])
        self.assertEqual(verify.data["student_name"], "Aluno Operacional")

    def test_parent_meeting_slot_lifecycle(self):
        self.client.force_authenticate(user=self.prof_user)
        slot = self.client.post(
            "/school/meeting-slots/",
            {
                "date": (timezone.localdate() + timedelta(days=4)).isoformat(),
                "start_time": "14:00",
                "end_time": "14:30",
                "location": "Sala 12",
            },
            format="json",
        )
        self.assertEqual(slot.status_code, status.HTTP_201_CREATED)
        slot_id = slot.data["id"]

        self.client.force_authenticate(user=self.guardian_user)
        book = self.client.post(
            f"/school/meeting-slots/{slot_id}/book/",
            {"topic": "Acompanhamento de notas"},
            format="json",
        )
        self.assertEqual(book.status_code, status.HTTP_200_OK)
        self.assertEqual(book.data["status"], "BOOKED")

        cancel = self.client.post(f"/school/meeting-slots/{slot_id}/cancel/")
        self.assertEqual(cancel.status_code, status.HTTP_200_OK)
        self.assertEqual(cancel.data["status"], "AVAILABLE")

    def test_support_ticket_protocol_reply_and_status(self):
        self.client.force_authenticate(user=self.guardian_user)
        ticket = self.client.post(
            "/school/tickets/",
            {
                "category": "DOCUMENT",
                "subject": "Segunda via de histórico",
                "message": "Preciso da via carimbada.",
            },
            format="json",
        )
        self.assertEqual(ticket.status_code, status.HTTP_201_CREATED)
        self.assertTrue(ticket.data["protocol"].startswith("SEC-"))
        ticket_id = ticket.data["id"]

        self.client.force_authenticate(user=self.staff)
        reply = self.client.post(
            f"/school/tickets/{ticket_id}/reply/",
            {"body": "Documento disponível na secretaria."},
            format="json",
        )
        self.assertEqual(reply.status_code, status.HTTP_201_CREATED)

        close = self.client.post(
            f"/school/tickets/{ticket_id}/update-status/",
            {"status": "RESOLVED"},
            format="json",
        )
        self.assertEqual(close.status_code, status.HTTP_200_OK)
        self.assertEqual(close.data["status"], "RESOLVED")

    def test_digital_student_card_endpoint(self):
        self.client.force_authenticate(user=self.student_user)
        res = self.client.get(f"/students/{self.student.id}/student-card/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["registration_number"], "OP001")
        self.assertTrue(res.data["qr_data_uri"].startswith("data:image/svg+xml;base64,"))
