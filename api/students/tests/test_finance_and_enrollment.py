from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase
from school.models import Group
from students.models import Guardian, Student, Tuition

User = get_user_model()


class FinanceAndEnrollmentTest(APITestCase):
    def setUp(self):
        self.staff = User.objects.create_user(
            email="fin_staff@example.com",
            password="password123",
            name="Fin Staff",
            role=User.Role.STAFF,
        )
        self.student_user = User.objects.create_user(
            email="fin_student@example.com",
            password="password123",
            name="Fin Student",
            role=User.Role.STUDENT,
        )
        self.guardian_user = User.objects.create_user(
            email="fin_guardian@example.com",
            password="password123",
            name="Fin Guardian",
            role=User.Role.GUARDIAN,
        )
        self.group1 = Group.objects.create(short_name="8A", full_name="8º Ano A")
        self.group2 = Group.objects.create(short_name="9A", full_name="9º Ano A")
        self.student = Student.objects.create(
            user=self.student_user,
            full_name="Aluno Fin",
            registration_number="FIN001",
            phone_number="(11) 97654-3210",
            cpf="52998224725",
            birthday="2011-01-01",
            address="01310200",
            group=self.group1,
        )
        self.guardian = Guardian.objects.create(
            user=self.guardian_user,
            full_name="Resp Fin",
            student=self.student,
            phone_number="(11) 99123-4567",
            cpf="39053344705",
            birthday="1981-01-01",
            address="01310200",
        )
        today = timezone.localdate()
        self.tuition = Tuition.objects.create(
            student=self.student,
            amount=Decimal("650.00"),
            due_date=today + timedelta(days=5),
            status="PENDING",
            reference_month=today.replace(day=1),
        )

    def test_pix_checkout_settlement_and_receipt_pdf(self):
        self.client.force_authenticate(user=self.guardian_user)

        checkout = self.client.post(
            f"/students/tuitions/{self.tuition.id}/checkout/",
            {"payment_method": "PIX"},
            format="json",
        )
        self.assertEqual(checkout.status_code, status.HTTP_200_OK)
        self.assertIn("pix_code", checkout.data)
        self.assertIn("qr_data_uri", checkout.data)

        paid = self.client.post(
            f"/students/tuitions/{self.tuition.id}/pay/",
            {
                "payment_method": "PIX",
                "transaction_code": checkout.data["transaction_code"],
            },
            format="json",
        )
        self.assertEqual(paid.status_code, status.HTTP_200_OK)
        self.assertEqual(paid.data["status"], "PAID")
        self.assertTrue(paid.data["receipt_code"].startswith("REC-"))

        receipt = self.client.get(
            f"/students/tuitions/{self.tuition.id}/download-receipt/"
        )
        self.assertEqual(receipt.status_code, status.HTTP_200_OK)
        self.assertEqual(receipt["Content-Type"], "application/pdf")

    def test_online_reenrollment_document_upload_and_approval(self):
        # Guardian submits online re-enrollment
        self.client.force_authenticate(user=self.guardian_user)
        enroll_res = self.client.post(
            "/students/enrollments/",
            {
                "student": self.student.id,
                "group": self.group2.id,
                "year": 2027,
                "is_reenrollment": True,
            },
            format="json",
        )
        self.assertEqual(enroll_res.status_code, status.HTTP_201_CREATED)
        enrollment_id = enroll_res.data["id"]
        self.assertEqual(enroll_res.data["status"], "PENDING")

        # Guardian uploads RG document
        doc_file = SimpleUploadedFile("rg.pdf", b"%PDF-1.4 sample", content_type="application/pdf")
        doc_res = self.client.post(
            "/students/enrollment-documents/",
            {"enrollment": enrollment_id, "document_type": "RG", "file": doc_file},
            format="multipart",
        )
        self.assertEqual(doc_res.status_code, status.HTTP_201_CREATED)

        # Staff approves -> updates student group automatically
        self.client.force_authenticate(user=self.staff)
        approve_res = self.client.post(
            f"/students/enrollments/{enrollment_id}/approve/"
        )
        self.assertEqual(approve_res.status_code, status.HTTP_200_OK)
        self.assertEqual(approve_res.data["status"], "APPROVED")
        self.student.refresh_from_db()
        self.assertEqual(self.student.group_id, self.group2.id)
