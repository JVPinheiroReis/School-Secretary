from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from rest_framework import status
from rest_framework.test import APIRequestFactory, APITestCase

from users.permissions import (
    IsOwnerOrStaff,
    IsProfessor,
    IsStaff,
    IsStudent,
    IsSuperUser,
)

User = get_user_model()


class PermissionsUnitTest(APITestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.student = User.objects.create_user(
            email="perm_student@example.com",
            password="password123",
            name="Student",
            role=User.Role.STUDENT,
        )
        self.professor = User.objects.create_user(
            email="perm_prof@example.com",
            password="password123",
            name="Professor",
            role=User.Role.PROFESSOR,
        )
        self.staff = User.objects.create_user(
            email="perm_staff@example.com",
            password="password123",
            name="Staff",
            role=User.Role.STAFF,
        )
        self.superuser = User.objects.create_superuser(
            email="perm_super@example.com",
            password="password123",
            name="Super",
        )

    def _make_request(self, user):
        req = self.factory.get("/")
        req.user = user
        return req

    def test_anonymous_user_denied_all_custom_permissions(self):
        req = self._make_request(AnonymousUser())
        for perm_cls in [IsSuperUser, IsStaff, IsProfessor, IsStudent, IsOwnerOrStaff]:
            with self.subTest(permission=perm_cls.__name__):
                perm = perm_cls()
                self.assertFalse(perm.has_permission(req, None))

    def test_role_permission_matrix(self):
        matrix = [
            (IsSuperUser, self.student, False),
            (IsSuperUser, self.staff, False),
            (IsSuperUser, self.superuser, True),
            (IsStaff, self.student, False),
            (IsStaff, self.professor, False),
            (IsStaff, self.staff, True),
            (IsStaff, self.superuser, True),
            (IsProfessor, self.student, False),
            (IsProfessor, self.professor, True),
            (IsProfessor, self.staff, True),
            (IsStudent, self.student, True),
            (IsStudent, self.professor, False),
            (IsStudent, self.staff, True),
        ]
        for perm_cls, user, expected in matrix:
            with self.subTest(permission=perm_cls.__name__, role=user.role):
                req = self._make_request(user)
                self.assertEqual(perm_cls().has_permission(req, None), expected)

    def test_is_owner_or_staff_object_permission(self):
        perm = IsOwnerOrStaff()
        self.assertTrue(
            perm.has_object_permission(self._make_request(self.student), None, self.student)
        )
        self.assertFalse(
            perm.has_object_permission(self._make_request(self.student), None, self.professor)
        )
        self.assertTrue(
            perm.has_object_permission(self._make_request(self.staff), None, self.student)
        )


class UserViewsTest(APITestCase):
    def setUp(self):
        self.student = User.objects.create_user(
            email="student@example.com",
            password="password123",
            name="Student User",
            role=User.Role.STUDENT,
        )
        self.other_student = User.objects.create_user(
            email="other@example.com",
            password="password123",
            name="Other Student",
            role=User.Role.STUDENT,
        )
        self.staff = User.objects.create_user(
            email="staff@example.com",
            password="password123",
            name="Staff User",
            role=User.Role.STAFF,
        )

    def test_jwt_obtain_and_refresh_token(self):
        res = self.client.post(
            "/users/token/",
            {"email": "student@example.com", "password": "password123"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)

        refresh_res = self.client.post(
            "/users/token/refresh/",
            {"refresh": res.data["refresh"]},
            format="json",
        )
        self.assertEqual(refresh_res.status_code, status.HTTP_200_OK)
        self.assertIn("access", refresh_res.data)

    def test_jwt_obtain_rejects_invalid_credentials(self):
        res = self.client.post(
            "/users/token/",
            {"email": "student@example.com", "password": "wrong"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_endpoint_requires_auth_and_returns_current_user(self):
        unauth = self.client.get("/users/me/")
        self.assertEqual(unauth.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(user=self.student)
        res = self.client.get("/users/me/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["email"], self.student.email)
        self.assertEqual(res.data["role"], User.Role.STUDENT)
        self.assertTrue(res.data["is_active"])

    def test_user_list_rbac(self):
        self.client.force_authenticate(user=self.student)
        self.assertEqual(self.client.get("/users/").status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.staff)
        res = self.client.get("/users/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(res.data), 3)

    def test_user_retrieve_owner_or_staff(self):
        self.client.force_authenticate(user=self.student)
        self.assertEqual(
            self.client.get(f"/users/{self.student.id}/").status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            self.client.get(f"/users/{self.other_student.id}/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.client.force_authenticate(user=self.staff)
        self.assertEqual(
            self.client.get(f"/users/{self.other_student.id}/").status_code,
            status.HTTP_200_OK,
        )
