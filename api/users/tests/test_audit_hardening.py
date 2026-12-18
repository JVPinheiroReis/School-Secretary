from datetime import date, time, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.utils import timezone
from resources.models import Resource, ResourceLoan
from rest_framework import status
from rest_framework.test import APITestCase
from school.models import (
    AgendaItem,
    Event,
    EventRegistration,
    Group,
    Lesson,
    Notification,
    ParentMeetingSlot,
    Professor,
    Room,
    RoomReservation,
    Subject,
    WeeklyLessonPlan,
)
from students.models import (
    AbsenceJustification,
    Enrollment,
    EnrollmentDocument,
    Grade,
    Guardian,
    Presence,
    Student,
    Tuition,
)

User = get_user_model()


class AuditHardeningTest(APITestCase):
    def setUp(self):
        self.superuser = User.objects.create_superuser(
            email="audit_root@example.com",
            password="password123",
            name="Audit Root",
        )
        self.staff = User.objects.create_user(
            email="audit_staff@example.com",
            password="password123",
            name="Audit Staff",
            role=User.Role.STAFF,
        )
        self.prof1_user = User.objects.create_user(
            email="prof1@example.com",
            password="password123",
            name="Prof One",
            role=User.Role.PROFESSOR,
        )
        self.prof2_user = User.objects.create_user(
            email="prof2@example.com",
            password="password123",
            name="Prof Two",
            role=User.Role.PROFESSOR,
        )
        self.student1_user = User.objects.create_user(
            email="stud1@example.com",
            password="password123",
            name="Student One",
            role=User.Role.STUDENT,
        )
        self.student2_user = User.objects.create_user(
            email="stud2@example.com",
            password="password123",
            name="Student Two",
            role=User.Role.STUDENT,
        )
        self.guardian1_user = User.objects.create_user(
            email="guard1@example.com",
            password="password123",
            name="Guardian One",
            role=User.Role.GUARDIAN,
        )
        self.guardian2_user = User.objects.create_user(
            email="guard2@example.com",
            password="password123",
            name="Guardian Two",
            role=User.Role.GUARDIAN,
        )

        self.subject1 = Subject.objects.create(short_name="MAT1", full_name="Matemática Audit")
        self.subject2 = Subject.objects.create(short_name="HIS1", full_name="História Audit")
        self.group1 = Group.objects.create(short_name="A1", full_name="Turma Audit 1")
        self.group2 = Group.objects.create(short_name="A2", full_name="Turma Audit 2")

        self.prof1 = Professor.objects.create(
            user=self.prof1_user,
            full_name="Professor One",
            phone_number="(11) 91111-1111",
            cpf="11144477735",
            birthday="1980-01-01",
            address="01310100",
            subject=self.subject1,
        )
        self.prof2 = Professor.objects.create(
            user=self.prof2_user,
            full_name="Professor Two",
            phone_number="(11) 92222-2222",
            cpf="64382979099",
            birthday="1981-01-01",
            address="01310100",
            subject=self.subject2,
        )
        self.lesson1 = Lesson.objects.create(
            group=self.group1, professor=self.prof1, subject=self.subject1, day=1, time=1
        )
        self.lesson2 = Lesson.objects.create(
            group=self.group2, professor=self.prof2, subject=self.subject2, day=2, time=1
        )
        self.student1 = Student.objects.create(
            user=self.student1_user,
            full_name="Alice Audit",
            registration_number="AUD001",
            phone_number="(11) 93333-3333",
            cpf="52998224725",
            birthday="2010-01-01",
            address="01310200",
            group=self.group1,
        )
        self.student2 = Student.objects.create(
            user=self.student2_user,
            full_name="Bruno Audit",
            registration_number="AUD002",
            phone_number="(11) 94444-4444",
            cpf="68588002043",
            birthday="2010-02-01",
            address="01310200",
            group=self.group2,
        )
        self.guardian1 = Guardian.objects.create(
            user=self.guardian1_user,
            full_name="Guard Alice",
            student=self.student1,
            phone_number="(11) 95555-5555",
            cpf="39053344705",
            birthday="1980-05-05",
            address="01310200",
        )
        self.guardian2 = Guardian.objects.create(
            user=self.guardian2_user,
            full_name="Guard Bruno",
            student=self.student2,
            phone_number="(11) 96666-6666",
            cpf="35603513080",
            birthday="1980-06-06",
            address="01310200",
        )

    def test_search_by_email_does_not_500_on_all_four_viewsets(self):
        self.client.force_authenticate(user=self.staff)
        for url in [
            "/students/?search=stud1@example.com",
            "/students/guardians/?search=guard1@example.com",
            "/school/professors/?search=prof1@example.com",
            "/school/lessons/?search=prof1@example.com",
        ]:
            with self.subTest(url=url):
                res = self.client.get(url)
                self.assertEqual(res.status_code, status.HTTP_200_OK)
                self.assertEqual(len(res.data), 1)

    def test_staff_cannot_create_promote_modify_or_delete_superuser_or_self(self):
        self.client.force_authenticate(user=self.staff)

        # Cannot create SUPERUSER
        create_res = self.client.post(
            "/users/",
            {
                "email": "evil@example.com",
                "name": "Evil",
                "password": "password123",
                "role": "SUPERUSER",
            },
            format="json",
        )
        self.assertEqual(create_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Cannot promote existing user to SUPERUSER
        promote_res = self.client.patch(
            f"/users/{self.student1_user.id}/",
            {"role": "SUPERUSER"},
            format="json",
        )
        self.assertEqual(promote_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Cannot update or delete SUPERUSER
        update_root = self.client.patch(
            f"/users/{self.superuser.id}/",
            {"name": "Hacked"},
            format="json",
        )
        self.assertEqual(update_root.status_code, status.HTTP_403_FORBIDDEN)
        delete_root = self.client.delete(f"/users/{self.superuser.id}/")
        self.assertEqual(delete_root.status_code, status.HTTP_403_FORBIDDEN)

        # Cannot delete self
        delete_self = self.client.delete(f"/users/{self.staff.id}/")
        self.assertEqual(delete_self.status_code, status.HTTP_403_FORBIDDEN)

    def test_2fa_setup_blocked_when_already_enabled(self):
        self.staff.two_factor_enabled = True
        self.staff.two_factor_secret = "JBSWY3DPEHPK3PXP"
        self.staff.save(update_fields=["two_factor_enabled", "two_factor_secret"])

        self.client.force_authenticate(user=self.staff)
        res = self.client.post("/users/2fa/setup/")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.staff.refresh_from_db()
        self.assertEqual(self.staff.two_factor_secret, "JBSWY3DPEHPK3PXP")

    def test_notification_create_blocked_for_student(self):
        self.client.force_authenticate(user=self.student1_user)
        res = self.client.post(
            "/school/notifications/",
            {
                "recipient": self.superuser.id,
                "notification_type": "GENERAL",
                "title": "Spoof",
                "message": "Fake alert",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_weekly_lesson_plan_isolation_and_ownership(self):
        plan1 = WeeklyLessonPlan.objects.create(
            professor=self.prof1,
            lesson=self.lesson1,
            week_start_date=date(2026, 12, 14),
            planning_content="Aula 1",
        )
        # Student sees no lesson plans
        self.client.force_authenticate(user=self.student1_user)
        res_stud = self.client.get("/school/weekly-plans/")
        self.assertEqual(res_stud.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res_stud.data), 0)

        # Other professor cannot see or edit plan1
        self.client.force_authenticate(user=self.prof2_user)
        self.assertEqual(len(self.client.get("/school/weekly-plans/").data), 0)
        res_patch = self.client.patch(
            f"/school/weekly-plans/{plan1.id}/",
            {"planning_content": "Hacked"},
            format="json",
        )
        self.assertEqual(res_patch.status_code, status.HTTP_404_NOT_FOUND)

    def test_room_reservation_and_parent_meeting_ownership(self):
        room = Room.objects.create(name="Lab Audit", room_type="LAB", capacity=30)
        reservation = RoomReservation.objects.create(
            room=room,
            reserved_by=self.prof1,
            purpose="Experimento",
            date=timezone.localdate() + timedelta(days=2),
            start_time=time(9, 0),
            end_time=time(10, 0),
        )
        self.client.force_authenticate(user=self.prof2_user)
        self.assertEqual(
            self.client.patch(
                f"/school/room-reservations/{reservation.id}/",
                {"purpose": "Tomar sala"},
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.delete(f"/school/room-reservations/{reservation.id}/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        slot = ParentMeetingSlot.objects.create(
            host=self.prof1_user,
            date=timezone.localdate() + timedelta(days=3),
            start_time=time(14, 0),
            end_time=time(14, 30),
        )
        # Student cannot book parent meeting
        self.client.force_authenticate(user=self.student1_user)
        self.assertEqual(
            self.client.post(f"/school/meeting-slots/{slot.id}/book/").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        # Another professor cannot delete host's slot
        self.client.force_authenticate(user=self.prof2_user)
        self.assertEqual(
            self.client.delete(f"/school/meeting-slots/{slot.id}/").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        # Guardian can book
        self.client.force_authenticate(user=self.guardian1_user)
        self.assertEqual(
            self.client.post(
                f"/school/meeting-slots/{slot.id}/book/",
                {"topic": "Notas"},
                format="json",
            ).status_code,
            status.HTTP_200_OK,
        )

    def test_strict_professor_scoping_on_reports_guardians_and_events(self):
        Grade.objects.create(
            student=self.student1, subject=self.subject1, year=2026, bimester="1B", value=4.0
        )
        Grade.objects.create(
            student=self.student2, subject=self.subject2, year=2026, bimester="1B", value=3.0
        )
        event = Event.objects.create(
            title="Feira Audit",
            start_date=timezone.localdate() + timedelta(days=4),
            end_date=timezone.localdate() + timedelta(days=4),
            allow_registration=True,
        )
        EventRegistration.objects.create(event=event, student=self.student1)
        EventRegistration.objects.create(event=event, student=self.student2)

        self.client.force_authenticate(user=self.prof1_user)

        guardians = self.client.get("/students/guardians/").data
        self.assertEqual([g["full_name"] for g in guardians], ["Guard Alice"])

        attention = self.client.get("/students/students-needing-attention/").data
        self.assertEqual({item["student_id"] for item in attention}, {self.student1.id})

        efficiency = self.client.get("/students/efficiency-analysis/?year=2026").data
        self.assertEqual(efficiency["summary"]["total_students_evaluated"], 1)

        event_regs = self.client.get("/school/event-registrations/").data
        self.assertEqual([r["student"] for r in event_regs], [self.student1.id])

        participants = self.client.get(f"/school/events/{event.id}/participants/").data
        self.assertEqual([p["student_id"] for p in participants], [self.student1.id])

    def test_resource_loan_unavailable_check_and_destroy_resets_status(self):
        resource = Resource.objects.create(
            name="Projetor Audit", resource_type="EQUIPMENT", status="AVAILABLE"
        )
        self.client.force_authenticate(user=self.staff)
        res1 = self.client.post(
            "/resources/loans/",
            {
                "resource": resource.id,
                "student": self.student1.id,
                "loan_date": timezone.localdate().isoformat(),
                "return_date": (timezone.localdate() + timedelta(days=7)).isoformat(),
            },
            format="json",
        )
        self.assertEqual(res1.status_code, status.HTTP_201_CREATED)
        resource.refresh_from_db()
        self.assertEqual(resource.status, "IN_USE")

        # Cannot loan an already IN_USE resource
        res2 = self.client.post(
            "/resources/loans/",
            {
                "resource": resource.id,
                "student": self.student2.id,
                "loan_date": timezone.localdate().isoformat(),
                "return_date": (timezone.localdate() + timedelta(days=7)).isoformat(),
            },
            format="json",
        )
        self.assertEqual(res2.status_code, status.HTTP_400_BAD_REQUEST)

        # Deleting active loan restores AVAILABLE
        loan_id = res1.data["id"]
        self.assertEqual(
            self.client.delete(f"/resources/loans/{loan_id}/").status_code,
            status.HTTP_204_NO_CONTENT,
        )
        resource.refresh_from_db()
        self.assertEqual(resource.status, "AVAILABLE")

    def test_absence_justification_cannot_be_edited_after_approval(self):
        just = AbsenceJustification.objects.create(
            student=self.student1,
            date=timezone.localdate(),
            reason="Atestado",
        )
        self.client.force_authenticate(user=self.staff)
        self.assertEqual(
            self.client.post(f"/students/absence-justifications/{just.id}/approve/").status_code,
            status.HTTP_200_OK,
        )
        self.client.force_authenticate(user=self.student1_user)
        edit_res = self.client.patch(
            f"/students/absence-justifications/{just.id}/",
            {"reason": "Motivo alterado"},
            format="json",
        )
        self.assertEqual(edit_res.status_code, status.HTTP_403_FORBIDDEN)

    def test_compact_student_list_and_server_side_filters(self):
        Grade.objects.create(
            student=self.student1, subject=self.subject1, year=2026, bimester="1B", value=8.5
        )
        Grade.objects.create(
            student=self.student2, subject=self.subject2, year=2026, bimester="2B", value=7.0
        )
        today = timezone.localdate()
        Presence.objects.create(student=self.student1, date=today, presence=True)
        Presence.objects.create(student=self.student2, date=today, presence=False)

        self.client.force_authenticate(user=self.staff)
        compact = self.client.get("/students/?compact=true")
        self.assertEqual(compact.status_code, status.HTTP_200_OK)
        self.assertNotIn("grades_details", compact.data[0])
        self.assertIn("registration_number", compact.data[0])

        by_group = self.client.get(f"/students/?compact=true&group={self.group1.id}")
        self.assertEqual([s["id"] for s in by_group.data], [self.student1.id])

        grades_filtered = self.client.get(
            f"/students/grades/?group={self.group1.id}&subject={self.subject1.id}&bimester=1B&year=2026"
        )
        self.assertEqual(len(grades_filtered.data), 1)
        self.assertEqual(grades_filtered.data[0]["student"], self.student1.id)

        pres_filtered = self.client.get(
            f"/students/presences/?student={self.student1.id}&date={today.isoformat()}"
        )
        self.assertEqual(len(pres_filtered.data), 1)
        self.assertTrue(pres_filtered.data[0]["presence"])

    def test_agenda_submissions_count_annotated_and_bulk_notifications(self):
        AgendaItem.objects.create(
            title="Prova Bulk",
            subject=self.subject1,
            category="EXAM",
            date=timezone.localdate() + timedelta(days=5),
        )
        self.assertEqual(
            Notification.objects.filter(title__icontains="Prova Bulk").count(), 2
        )
        self.client.force_authenticate(user=self.staff)
        with CaptureQueriesContext(connection) as ctx:
            res = self.client.get("/school/agenda/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data[0]["submissions_count"], 0)
        self.assertLessEqual(len(ctx), 3)

    def test_enrollment_document_delete_restricted_to_staff_and_tuition_cash_restricted(self):
        enrollment = Enrollment.objects.create(
            student=self.student1, group=self.group1, year=2026
        )
        doc = EnrollmentDocument.objects.create(
            enrollment=enrollment,
            document_type="RG",
            file=SimpleUploadedFile("rg.pdf", b"%PDF-1.4", content_type="application/pdf"),
        )
        self.client.force_authenticate(user=self.guardian1_user)
        self.assertEqual(
            self.client.delete(f"/students/enrollment-documents/{doc.id}/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        tuition = Tuition.objects.create(
            student=self.student1,
            amount=Decimal("500.00"),
            due_date=timezone.localdate() + timedelta(days=5),
            reference_month=timezone.localdate().replace(day=1),
        )
        self.assertEqual(
            self.client.post(
                f"/students/tuitions/{tuition.id}/pay/",
                {"payment_method": "CASH"},
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
