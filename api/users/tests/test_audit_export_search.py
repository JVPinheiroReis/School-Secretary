import zipfile
from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework import status
from rest_framework.test import APITestCase
from school.models import Group, Subject
from students.models import Grade, Student
from users.models import AuditLog

User = get_user_model()


class AuditExportImportSearchTest(APITestCase):
    def setUp(self):
        self.staff = User.objects.create_user(
            email="aud_staff@example.com",
            password="password123",
            name="Audit Staff",
            role=User.Role.STAFF,
        )
        self.student_user = User.objects.create_user(
            email="aud_student@example.com",
            password="password123",
            name="Mariana Audit",
            role=User.Role.STUDENT,
        )
        self.group = Group.objects.create(short_name="1EM", full_name="1º EM")
        self.subject = Subject.objects.create(short_name="QUI", full_name="Química")
        self.student = Student.objects.create(
            user=self.student_user,
            full_name="Mariana Audit",
            registration_number="AUD001",
            phone_number="(11) 97654-3210",
            cpf="52998224725",
            birthday="2010-01-01",
            address="01310200",
            group=self.group,
        )

    def test_audit_log_recorded_and_paginated(self):
        Grade.objects.create(
            student=self.student,
            subject=self.subject,
            year=2026,
            bimester="1B",
            value=8.0,
        )
        self.assertTrue(AuditLog.objects.filter(model_name="Grade", action="CREATE").exists())

        self.client.force_authenticate(user=self.staff)
        res = self.client.get("/users/audit-logs/?page=1&page_size=5")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("results", res.data)
        self.assertGreaterEqual(res.data["count"], 1)

        # Student cannot view audit logs
        self.client.force_authenticate(user=self.student_user)
        self.assertEqual(
            self.client.get("/users/audit-logs/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_csv_import_and_csv_xlsx_exports(self):
        self.client.force_authenticate(user=self.staff)
        csv_bytes = (
            "full_name,email,registration_number,cpf,phone_number,birthday,address,group_id\n"
            f"Pedro Bulk,pedro.bulk@example.com,BLK001,64382979099,(11) 98888-1111,2010-05-05,01310100,{self.group.id}\n"
        ).encode("utf-8")
        upload = SimpleUploadedFile("students.csv", csv_bytes, content_type="text/csv")

        imp_res = self.client.post(
            "/students/import-csv/", {"file": upload}, format="multipart"
        )
        self.assertEqual(imp_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(imp_res.data["created"], 1)
        self.assertTrue(Student.objects.filter(registration_number="BLK001").exists())

        csv_exp = self.client.get("/students/export/?dataset=students&export_format=csv")
        self.assertEqual(csv_exp.status_code, status.HTTP_200_OK)
        self.assertIn("Pedro Bulk", csv_exp.content.decode("utf-8"))

        xlsx_exp = self.client.get("/students/export/?dataset=students&export_format=xlsx")
        self.assertEqual(xlsx_exp.status_code, status.HTTP_200_OK)
        with zipfile.ZipFile(BytesIO(xlsx_exp.content)) as zf:
            self.assertIn("xl/worksheets/sheet1.xml", zf.namelist())
            xml_content = zf.read("xl/worksheets/sheet1.xml").decode("utf-8")
            self.assertIn("Pedro Bulk", xml_content)

    def test_global_search(self):
        self.client.force_authenticate(user=self.staff)
        res = self.client.get("/school/global-search/?q=Mariana")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(any(item["type"] == "STUDENT" for item in res.data))
