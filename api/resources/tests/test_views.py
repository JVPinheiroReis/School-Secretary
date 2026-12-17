from datetime import timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from resources.models import Resource, ResourceLoan
from students.models import Student

User = get_user_model()


class ResourcesViewsTest(APITestCase):
    def setUp(self):
        self.staff = User.objects.create_user(
            email="res_staff@example.com",
            password="password123",
            name="Staff",
            role=User.Role.STAFF,
        )
        self.user_s1 = User.objects.create_user(
            email="res_s1@example.com",
            password="password123",
            name="Student 1",
            role=User.Role.STUDENT,
        )
        self.user_s2 = User.objects.create_user(
            email="res_s2@example.com",
            password="password123",
            name="Student 2",
            role=User.Role.STUDENT,
        )
        self.student1 = Student.objects.create(
            user=self.user_s1,
            full_name="Student One",
            registration_number="RES001",
            phone_number="(86) 98870-1869",
            cpf="64382979099",
            birthday="2005-01-01",
            address="71880729",
        )
        self.student2 = Student.objects.create(
            user=self.user_s2,
            full_name="Student Two",
            registration_number="RES002",
            phone_number="(86) 98870-1868",
            cpf="68588002043",
            birthday="2005-02-02",
            address="71880729",
        )
        self.resource = Resource.objects.create(
            name="Notebook Lab 01",
            resource_type="COMPUTER",
            description="Dell Latitude",
        )
        today = timezone.now().date()
        self.loan1 = ResourceLoan.objects.create(
            resource=self.resource,
            student=self.student1,
            loan_date=today,
            return_date=today + timedelta(days=7),
        )
        self.loan2 = ResourceLoan.objects.create(
            resource=self.resource,
            student=self.student2,
            loan_date=today,
            return_date=today + timedelta(days=7),
        )

    def test_resources_rbac(self):
        self.assertEqual(self.client.get("/resources/").status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(user=self.user_s1)
        self.assertEqual(self.client.get("/resources/").status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.client.post(
                "/resources/",
                {"name": "Projector", "resource_type": "EQUIPMENT", "description": "HD"},
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.client.force_authenticate(user=self.staff)
        res = self.client.post(
            "/resources/",
            {"name": "Projector", "resource_type": "EQUIPMENT", "description": "HD"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)

    def test_resource_loans_queryset_isolation(self):
        self.client.force_authenticate(user=self.user_s1)
        res = self.client.get("/resources/loans/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        loan_ids = [item["id"] for item in res.data]
        self.assertEqual(loan_ids, [self.loan1.id])

        self.client.force_authenticate(user=self.staff)
        staff_res = self.client.get("/resources/loans/")
        self.assertEqual(staff_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(staff_res.data), 2)
