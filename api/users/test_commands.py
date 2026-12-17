import os
from io import StringIO
from unittest.mock import patch

from django.core.management import call_command
from django.test import TestCase, override_settings

from users.management.commands.ensure_dev_root import (
    DEFAULT_ROOT_EMAIL,
    DEFAULT_ROOT_NAME,
    DEFAULT_ROOT_PASSWORD,
)
from users.models import User


class EnsureDevRootCommandTest(TestCase):
    @override_settings(DEBUG=True)
    @patch.dict(os.environ, {}, clear=False)
    def test_creates_default_root_user_in_debug_mode(self):
        os.environ.pop("DEV_ROOT_EMAIL", None)
        os.environ.pop("DEV_ROOT_NAME", None)
        os.environ.pop("DEV_ROOT_PASSWORD", None)

        out = StringIO()
        call_command("ensure_dev_root", stdout=out)

        user = User.objects.get(email=DEFAULT_ROOT_EMAIL)
        self.assertEqual(user.name, DEFAULT_ROOT_NAME)
        self.assertEqual(user.role, User.Role.SUPERUSER)
        self.assertTrue(user.is_staff)
        self.assertTrue(user.is_superuser)
        self.assertTrue(user.check_password(DEFAULT_ROOT_PASSWORD))
        self.assertIn("created successfully", out.getvalue())

    @override_settings(DEBUG=True)
    def test_command_is_idempotent(self):
        call_command("ensure_dev_root", stdout=StringIO())
        out = StringIO()
        call_command("ensure_dev_root", stdout=out)

        self.assertEqual(User.objects.filter(email=DEFAULT_ROOT_EMAIL).count(), 1)
        self.assertIn("already exists", out.getvalue())

    @override_settings(DEBUG=False)
    def test_skips_when_debug_is_false(self):
        out = StringIO()
        call_command("ensure_dev_root", stdout=out)

        self.assertFalse(User.objects.filter(email=DEFAULT_ROOT_EMAIL).exists())
        self.assertIn("DEBUG is False", out.getvalue())

    @override_settings(DEBUG=False)
    def test_force_creates_when_debug_is_false(self):
        call_command("ensure_dev_root", force=True, stdout=StringIO())
        self.assertTrue(User.objects.filter(email=DEFAULT_ROOT_EMAIL).exists())

    @override_settings(DEBUG=True)
    @patch.dict(
        os.environ,
        {
            "DEV_ROOT_EMAIL": "custom.root@example.com",
            "DEV_ROOT_NAME": "Custom Root",
            "DEV_ROOT_PASSWORD": "custom-password-123",
        },
        clear=False,
    )
    def test_respects_custom_environment_variables(self):
        call_command("ensure_dev_root", stdout=StringIO())

        user = User.objects.get(email="custom.root@example.com")
        self.assertEqual(user.name, "Custom Root")
        self.assertEqual(user.role, User.Role.SUPERUSER)
        self.assertTrue(user.check_password("custom-password-123"))
