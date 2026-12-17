from datetime import timedelta

from django.contrib.auth import get_user_model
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
    Room,
    Subject,
)
from students.models import Student

User = get_user_model()


class SchoolViewsTest(APITestCase):
    def setUp(self):
        self.staff = User.objects.create_user(
            email="sch_staff@example.com",
            password="password123",
            name="Staff",
            role=User.Role.STAFF,
        )
        self.prof_user = User.objects.create_user(
            email="sch_prof@example.com",
            password="password123",
            name="Professor",
            role=User.Role.PROFESSOR,
        )
        self.student_user = User.objects.create_user(
            email="sch_student@example.com",
            password="password123",
            name="Student",
            role=User.Role.STUDENT,
        )
        self.other_user = User.objects.create_user(
            email="sch_other@example.com",
            password="password123",
            name="Other",
            role=User.Role.STUDENT,
        )

        self.subject = Subject.objects.create(short_name="MAT", full_name="Matemática")
        self.group = Group.objects.create(short_name="1A", full_name="1º Ano A")
        self.professor = Professor.objects.create(
            user=self.prof_user,
            full_name="Prof. Euler",
            phone_number="(86) 98870-1869",
            cpf="56526047009",
            birthday="1980-05-10",
            address="71880729",
            subject=self.subject,
        )
        self.student = Student.objects.create(
            user=self.student_user,
            full_name="Aluno Um",
            registration_number="SCH001",
            phone_number="(86) 98870-1869",
            cpf="64382979099",
            birthday="2005-01-01",
            address="71880729",
            group=self.group,
        )
        self.lesson = Lesson.objects.create(
            group=self.group,
            professor=self.professor,
            subject=self.subject,
            time=1,
            day=1,
        )

    def test_subjects_rbac_matrix(self):
        self.assertEqual(
            self.client.get("/school/subjects/").status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

        for user, expected_post in [
            (self.student_user, status.HTTP_403_FORBIDDEN),
            (self.prof_user, status.HTTP_403_FORBIDDEN),
            (self.staff, status.HTTP_201_CREATED),
        ]:
            with self.subTest(role=user.role):
                self.client.force_authenticate(user=user)
                self.assertEqual(
                    self.client.get("/school/subjects/").status_code,
                    status.HTTP_200_OK,
                )
                res = self.client.post(
                    "/school/subjects/",
                    {"short_name": f"S{user.id}", "full_name": f"Subject {user.id}"},
                    format="json",
                )
                self.assertEqual(res.status_code, expected_post)

    def test_group_get_lessons_action(self):
        self.client.force_authenticate(user=self.student_user)
        res = self.client.get(f"/school/groups/{self.group.id}/get-lessons/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIsInstance(res.data, list)
        self.assertEqual(len(res.data), 7)
        self.assertEqual(res.data[1]["day"], "segunda-feira")
        self.assertEqual(res.data[1]["lessons"][0]["id"], self.lesson.id)

    def test_agenda_pendents_and_professor_write_rbac(self):
        now = timezone.now()
        AgendaItem.objects.create(
            title="Past Task",
            description="Old",
            subject=self.subject,
            date=now - timedelta(days=5),
        )
        AgendaItem.objects.create(
            title="Future Task",
            description="Upcoming",
            subject=self.subject,
            date=now + timedelta(days=5),
        )

        self.client.force_authenticate(user=self.student_user)
        pendents = self.client.get("/school/agenda/pendents/")
        self.assertEqual(pendents.status_code, status.HTTP_200_OK)
        titles = [item["title"] for item in pendents.data]
        self.assertIn("Future Task", titles)
        self.assertNotIn("Past Task", titles)

        # Student cannot create agenda item; Professor can
        payload = {
            "title": "New Homework",
            "description": "Exercises",
            "subject": self.subject.id,
            "date": (now.date() + timedelta(days=2)).isoformat(),
        }
        self.assertEqual(
            self.client.post("/school/agenda/", payload, format="json").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.client.force_authenticate(user=self.prof_user)
        self.assertEqual(
            self.client.post("/school/agenda/", payload, format="json").status_code,
            status.HTTP_201_CREATED,
        )

    def test_event_pendents_and_register_action(self):
        today = timezone.now().date()
        future_event = Event.objects.create(
            title="Feira de Ciências",
            description="Anual",
            start_date=today + timedelta(days=10),
            end_date=today + timedelta(days=11),
            allow_registration=True,
        )
        Event.objects.create(
            title="Evento Passado",
            description="Antigo",
            start_date=today - timedelta(days=10),
            end_date=today - timedelta(days=9),
        )

        self.client.force_authenticate(user=self.student_user)
        res = self.client.get("/school/events/pendents/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual([e["title"] for e in res.data], ["Feira de Ciências"])

        reg = self.client.post(
            f"/school/events/{future_event.id}/register/",
            {"student_id": self.student.id},
            format="json",
        )
        self.assertEqual(reg.status_code, status.HTTP_201_CREATED)

        # EventRegistration direct POST requires STAFF
        direct_post = self.client.post(
            "/school/event-registrations/",
            {"event": future_event.id, "student": self.student.id},
            format="json",
        )
        self.assertEqual(direct_post.status_code, status.HTTP_403_FORBIDDEN)

    def test_notifications_isolation_and_mark_read_actions(self):
        n1 = Notification.objects.create(
            recipient=self.student_user,
            title="Nota lançada",
            message="Sua nota foi publicada",
            notification_type="GRADE",
        )
        n2 = Notification.objects.create(
            recipient=self.student_user,
            title="Evento",
            message="Novo evento",
            notification_type="EVENT",
        )
        Notification.objects.create(
            recipient=self.other_user,
            title="Privada",
            message="Outro usuário",
            notification_type="GENERAL",
        )

        self.client.force_authenticate(user=self.student_user)
        res = self.client.get("/school/notifications/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 2)

        mark_one = self.client.post(f"/school/notifications/{n1.id}/mark-read/")
        self.assertEqual(mark_one.status_code, status.HTTP_200_OK)
        n1.refresh_from_db()
        self.assertTrue(n1.read)

        mark_all = self.client.post("/school/notifications/mark-all-read/")
        self.assertEqual(mark_all.status_code, status.HTTP_200_OK)
        n2.refresh_from_db()
        self.assertTrue(n2.read)

    def test_room_reservation_rbac(self):
        room = Room.objects.create(name="Lab 1", capacity=30, room_type="LAB")
        payload = {
            "room": room.id,
            "reserved_by": self.professor.id,
            "date": (timezone.now().date() + timedelta(days=3)).isoformat(),
            "start_time": "08:00:00",
            "end_time": "10:00:00",
            "purpose": "Aula prática",
        }
        self.client.force_authenticate(user=self.student_user)
        self.assertEqual(
            self.client.post("/school/room-reservations/", payload, format="json").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.client.force_authenticate(user=self.prof_user)
        self.assertEqual(
            self.client.post("/school/room-reservations/", payload, format="json").status_code,
            status.HTTP_201_CREATED,
        )
