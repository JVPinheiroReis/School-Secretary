from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from school.models import Group, Lesson, Professor, Subject
from students.models import Grade, Guardian, Presence, Student, Tuition

User = get_user_model()


class StudentsViewsTest(APITestCase):
    def setUp(self):
        self.staff = User.objects.create_user(
            email="stu_staff@example.com",
            password="password123",
            name="Staff",
            role=User.Role.STAFF,
        )
        self.prof_user = User.objects.create_user(
            email="stu_prof@example.com",
            password="password123",
            name="Professor",
            role=User.Role.PROFESSOR,
        )
        self.user_s1 = User.objects.create_user(
            email="stu_s1@example.com",
            password="password123",
            name="Student 1",
            role=User.Role.STUDENT,
        )
        self.user_s2 = User.objects.create_user(
            email="stu_s2@example.com",
            password="password123",
            name="Student 2",
            role=User.Role.STUDENT,
        )
        self.guardian_user = User.objects.create_user(
            email="stu_guard@example.com",
            password="password123",
            name="Guardian 1",
            role=User.Role.GUARDIAN,
        )

        self.group = Group.objects.create(short_name="2A", full_name="2º Ano A")
        self.subject = Subject.objects.create(short_name="BIO", full_name="Biologia")
        self.professor = Professor.objects.create(
            user=self.prof_user,
            full_name="Professor Bio",
            phone_number="(86) 98870-1869",
            cpf="56526047009",
            birthday="1980-05-10",
            address="71880729",
            subject=self.subject,
        )
        self.lesson = Lesson.objects.create(
            group=self.group,
            professor=self.professor,
            subject=self.subject,
            day=1,
            time=1,
        )

        self.student1 = Student.objects.create(
            user=self.user_s1,
            full_name="Student One",
            registration_number="S1001",
            phone_number="(86) 98870-1869",
            cpf="64382979099",
            birthday="2005-01-01",
            address="71880729",
            group=self.group,
        )
        self.student2 = Student.objects.create(
            user=self.user_s2,
            full_name="Student Two",
            registration_number="S1002",
            phone_number="(86) 98870-1868",
            cpf="68588002043",
            birthday="2005-03-03",
            address="71880729",
            group=self.group,
        )
        self.guardian = Guardian.objects.create(
            user=self.guardian_user,
            full_name="Guardian One",
            student=self.student1,
            phone_number="(86) 98870-1869",
            cpf="35603513080",
            birthday="1980-01-01",
            address="71880729",
        )

        self.grade1 = Grade.objects.create(
            student=self.student1,
            subject=self.subject,
            year=2026,
            bimester="1B",
            value=8.5,
        )
        self.grade2 = Grade.objects.create(
            student=self.student2,
            subject=self.subject,
            year=2026,
            bimester="1B",
            value=4.0,
        )

    def test_grades_queryset_isolation_and_rbac(self):
        self.client.force_authenticate(user=self.user_s1)
        res = self.client.get("/students/grades/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual([g["id"] for g in res.data], [self.grade1.id])

        # Guardian sees linked student's grades
        self.client.force_authenticate(user=self.guardian_user)
        guard_res = self.client.get("/students/grades/")
        self.assertEqual(guard_res.status_code, status.HTTP_200_OK)
        self.assertEqual([g["id"] for g in guard_res.data], [self.grade1.id])

        # Student cannot create grade; Professor can
        payload = {
            "student": self.student1.id,
            "subject": self.subject.id,
            "year": 2026,
            "bimester": "2B",
            "value": 9.0,
        }
        self.client.force_authenticate(user=self.user_s1)
        self.assertEqual(
            self.client.post("/students/grades/", payload, format="json").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.client.force_authenticate(user=self.prof_user)
        self.assertEqual(
            self.client.post("/students/grades/", payload, format="json").status_code,
            status.HTTP_201_CREATED,
        )

    def test_academic_report_and_attention_endpoints(self):
        self.client.force_authenticate(user=self.staff)
        report = self.client.get(f"/students/{self.student1.id}/academic-report/")
        self.assertEqual(report.status_code, status.HTTP_200_OK)

        attention = self.client.get("/students/students-needing-attention/")
        self.assertEqual(attention.status_code, status.HTTP_200_OK)

        efficiency = self.client.get("/students/efficiency-analysis/?year=2026")
        self.assertEqual(efficiency.status_code, status.HTTP_200_OK)

    def test_presence_absence_report(self):
        today = timezone.now().date()
        # 3 absences out of 4 classes = 75% absence (> 25%)
        for offset, present in [(0, False), (1, False), (2, False), (3, True)]:
            Presence.objects.create(
                student=self.student1,
                date=today - timedelta(days=offset),
                presence=present,
            )

        self.client.force_authenticate(user=self.prof_user)
        res = self.client.get("/students/presences/absence-report/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)

    def test_tuition_payment_history_and_financial_report(self):
        today = timezone.now().date()
        Tuition.objects.create(
            student=self.student1,
            amount=Decimal("500.00"),
            due_date=today,
            status="PAID",
            payment_date=today,
            reference_month=today,
        )

        self.client.force_authenticate(user=self.staff)
        history = self.client.get(
            f"/students/tuitions/payment-history/?student_id={self.student1.id}"
        )
        self.assertEqual(history.status_code, status.HTTP_200_OK)

        fin_report = self.client.get(
            f"/students/tuitions/financial-report/?student_id={self.student1.id}"
        )
        self.assertEqual(fin_report.status_code, status.HTTP_200_OK)

    def test_warnings_and_suspensions_rbac_and_issued_by(self):
        today = timezone.now().date()
        warning_payload = {
            "student": self.student1.id,
            "reason": "Repeated tardiness",
            "date": today.isoformat(),
        }
        suspension_payload = {
            "student": self.student1.id,
            "reason": "Serious disciplinary violation",
            "start_date": today.isoformat(),
            "end_date": (today + timedelta(days=2)).isoformat(),
        }

        # Professor cannot create warnings or suspensions (staff only)
        self.client.force_authenticate(user=self.prof_user)
        self.assertEqual(
            self.client.post(
                "/students/warnings/", warning_payload, format="json"
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.post(
                "/students/suspensions/", suspension_payload, format="json"
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Staff can create and issued_by defaults to request.user
        self.client.force_authenticate(user=self.staff)
        w_res = self.client.post("/students/warnings/", warning_payload, format="json")
        self.assertEqual(w_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(w_res.data["issued_by"], self.staff.id)
        self.assertEqual(w_res.data["issued_by_name"], self.staff.name)

        s_res = self.client.post(
            "/students/suspensions/", suspension_payload, format="json"
        )
        self.assertEqual(s_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(s_res.data["issued_by"], self.staff.id)
        self.assertEqual(s_res.data["issued_by_name"], self.staff.name)

        # Student sees only own warnings; other student sees none
        self.client.force_authenticate(user=self.user_s1)
        self.assertEqual(len(self.client.get("/students/warnings/").data), 1)
        self.client.force_authenticate(user=self.user_s2)
        self.assertEqual(len(self.client.get("/students/warnings/").data), 0)

    def test_group_performance_report_includes_students_performance(self):
        today = timezone.now().date()
        Presence.objects.create(student=self.student1, date=today, presence=True)
        Presence.objects.create(student=self.student2, date=today, presence=False)

        self.client.force_authenticate(user=self.prof_user)
        res = self.client.get(f"/school/groups/{self.group.id}/performance-report/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("students_performance", res.data)
        self.assertEqual(len(res.data["students_performance"]), 2)
        by_id = {row["student_id"]: row for row in res.data["students_performance"]}
        self.assertEqual(by_id[self.student1.id]["average_grade"], 8.5)
        self.assertEqual(by_id[self.student1.id]["attendance_rate"], 100.0)
        self.assertEqual(by_id[self.student2.id]["average_grade"], 4.0)
        self.assertEqual(by_id[self.student2.id]["attendance_rate"], 0.0)

    def test_strict_professor_isolation(self):
        other_group = Group.objects.create(short_name="3B", full_name="3º Ano B")
        other_subject = Subject.objects.create(short_name="FIS", full_name="Física")
        other_prof_user = User.objects.create_user(
            email="other_prof@example.com",
            password="password123",
            name="Other Professor",
            role=User.Role.PROFESSOR,
        )
        other_prof = Professor.objects.create(
            user=other_prof_user,
            full_name="Other Professor",
            phone_number="(86) 98870-1861",
            cpf="39053344705",
            birthday="1982-01-01",
            address="71880729",
            subject=other_subject,
        )
        Lesson.objects.create(
            group=other_group,
            professor=other_prof,
            subject=other_subject,
            day=2,
            time=1,
        )

        # Other professor cannot see self.group students/grades or create grades for them
        self.client.force_authenticate(user=other_prof_user)
        self.assertEqual(len(self.client.get("/students/").data), 0)
        self.assertEqual(len(self.client.get("/students/grades/").data), 0)
        self.assertEqual(
            self.client.post(
                "/students/grades/",
                {
                    "student": self.student1.id,
                    "subject": self.subject.id,
                    "year": 2026,
                    "bimester": "3B",
                    "value": 8.0,
                },
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.post(
                "/students/presences/",
                {
                    "student": self.student1.id,
                    "date": timezone.now().date().isoformat(),
                    "presence": True,
                },
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
