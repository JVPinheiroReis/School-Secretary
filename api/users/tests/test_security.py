from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.core import mail
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework import status
from rest_framework.test import APITestCase
from utils.qrcode_svg import generate_qr_svg, generate_qr_svg_data_uri
from utils.totp import get_totp_code

User = get_user_model()


class UserSecurityAnd2FATest(APITestCase):
    def setUp(self):
        self.staff = User.objects.create_user(
            email="sec_staff@example.com",
            password="InitialPassword123!",
            name="Security Staff",
            role=User.Role.STAFF,
        )
        self.student = User.objects.create_user(
            email="sec_student@example.com",
            password="StudentPassword123!",
            name="Security Student",
            role=User.Role.STUDENT,
        )

    def test_change_password_flow(self):
        self.client.force_authenticate(user=self.student)
        bad_res = self.client.post(
            "/users/change-password/",
            {
                "current_password": "WrongPassword!",
                "new_password": "NewStrongPassword456!",
            },
            format="json",
        )
        self.assertEqual(bad_res.status_code, status.HTTP_400_BAD_REQUEST)

        ok_res = self.client.post(
            "/users/change-password/",
            {
                "current_password": "StudentPassword123!",
                "new_password": "NewStrongPassword456!",
            },
            format="json",
        )
        self.assertEqual(ok_res.status_code, status.HTTP_200_OK)
        self.student.refresh_from_db()
        self.assertTrue(self.student.check_password("NewStrongPassword456!"))

    def test_password_reset_email_and_confirm(self):
        res = self.client.post(
            "/users/password-reset/",
            {"email": self.student.email},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("/reset-password?uid=", mail.outbox[0].body)

        uid = urlsafe_base64_encode(force_bytes(self.student.pk))
        token = default_token_generator.make_token(self.student)

        confirm = self.client.post(
            "/users/password-reset/confirm/",
            {
                "uid": uid,
                "token": token,
                "new_password": "ResetPassword789!",
            },
            format="json",
        )
        self.assertEqual(confirm.status_code, status.HTTP_200_OK)
        self.student.refresh_from_db()
        self.assertTrue(self.student.check_password("ResetPassword789!"))

    def test_staff_2fa_setup_verify_login_and_disable(self):
        # Student cannot setup staff 2FA
        self.client.force_authenticate(user=self.student)
        self.assertEqual(
            self.client.post("/users/2fa/setup/").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Staff sets up 2FA
        self.client.force_authenticate(user=self.staff)
        setup_res = self.client.post("/users/2fa/setup/")
        self.assertEqual(setup_res.status_code, status.HTTP_200_OK)
        secret = setup_res.data["secret"]
        self.assertIn("otpauth://totp/", setup_res.data["otpauth_uri"])
        self.assertTrue(setup_res.data["qr_data_uri"].startswith("data:image/svg+xml;base64,"))

        # Verify with valid TOTP
        valid_code = get_totp_code(secret)
        verify_res = self.client.post(
            "/users/2fa/verify/", {"code": valid_code}, format="json"
        )
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)
        self.staff.refresh_from_db()
        self.assertTrue(self.staff.two_factor_enabled)

        # Login without totp_code returns 400 + two_factor_required
        self.client.force_authenticate(user=None)
        login_no_code = self.client.post(
            "/users/token/",
            {"email": self.staff.email, "password": "InitialPassword123!"},
            format="json",
        )
        self.assertEqual(login_no_code.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertTrue(login_no_code.data.get("two_factor_required"))

        # Login with valid totp_code succeeds
        login_ok = self.client.post(
            "/users/token/",
            {
                "email": self.staff.email,
                "password": "InitialPassword123!",
                "totp_code": get_totp_code(secret),
            },
            format="json",
        )
        self.assertEqual(login_ok.status_code, status.HTTP_200_OK)
        self.assertIn("access", login_ok.data)

        # Disable 2FA
        self.client.force_authenticate(user=self.staff)
        disable_res = self.client.post(
            "/users/2fa/disable/",
            {"current_password": "InitialPassword123!"},
            format="json",
        )
        self.assertEqual(disable_res.status_code, status.HTTP_200_OK)
        self.staff.refresh_from_db()
        self.assertFalse(self.staff.two_factor_enabled)

    def test_qr_svg_generator(self):
        svg = generate_qr_svg("http://localhost:3000/verify/abc123")
        self.assertTrue(svg.startswith("<svg"))
        self.assertTrue(svg.endswith("</svg>"))
        uri = generate_qr_svg_data_uri("test")
        self.assertTrue(uri.startswith("data:image/svg+xml;base64,"))
