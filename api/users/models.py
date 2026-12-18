from django.contrib.auth.models import (
    AbstractBaseUser,
    BaseUserManager,
    PermissionsMixin,
)
from django.db import models


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("The Email field must be set")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        if password:
            user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("role", User.Role.SUPERUSER)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")
        if extra_fields.get("role") is not User.Role.SUPERUSER:
            raise ValueError("Superuser must have role of Superuser.")

        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    class Role(models.TextChoices):
        STUDENT = "STUDENT", "Student"
        GUARDIAN = "GUARDIAN", "Guardian"
        PROFESSOR = "PROFESSOR", "Professor"
        STAFF = "STAFF", "Staff"
        SUPERUSER = "SUPERUSER", "Superuser"

    email = models.EmailField(verbose_name="Email", unique=True)
    name = models.CharField(verbose_name="Name", max_length=255)
    role = models.CharField(
        verbose_name="Role", max_length=50, choices=Role.choices, default=Role.STUDENT
    )
    is_staff = models.BooleanField(verbose_name="Staff member", default=False)
    is_active = models.BooleanField(verbose_name="Active", default=True)
    two_factor_enabled = models.BooleanField(
        verbose_name="Two-factor authentication enabled", default=False
    )
    two_factor_secret = models.CharField(
        verbose_name="Two-factor secret", max_length=64, blank=True, default=""
    )

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["name"]

    @property
    def profile(self):
        if self.role == self.Role.STUDENT:
            return getattr(self, "student_profile", None)
        if self.role == self.Role.GUARDIAN:
            return getattr(self, "guardian_profile", None)
        if self.role == self.Role.PROFESSOR:
            return getattr(self, "professor_profile", None)
        return None

    def save(self, *args, **kwargs):
        if self.role == self.Role.SUPERUSER:
            self.is_staff = True
            self.is_superuser = True
        elif self.role == self.Role.STAFF:
            self.is_staff = True
            self.is_superuser = False
        else:
            self.is_staff = False
            self.is_superuser = False
        super().save(*args, **kwargs)

    def __str__(self):
        return self.email

    class Meta:
        verbose_name = "User"
        verbose_name_plural = "Users"


class AuditLog(models.Model):
    ACTION_CHOICES = [
        ("CREATE", "Create"),
        ("UPDATE", "Update"),
        ("DELETE", "Delete"),
    ]

    actor = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        verbose_name="Actor",
        related_name="audit_logs",
    )
    actor_name = models.CharField(
        verbose_name="Actor name", max_length=255, default="System"
    )
    action = models.CharField(
        verbose_name="Action", max_length=16, choices=ACTION_CHOICES
    )
    model_name = models.CharField(verbose_name="Model name", max_length=64)
    object_id = models.CharField(verbose_name="Object ID", max_length=64, blank=True)
    summary = models.TextField(verbose_name="Summary", blank=True, default="")
    created_at = models.DateTimeField(verbose_name="Created at", auto_now_add=True)

    class Meta:
        verbose_name = "Audit Log"
        verbose_name_plural = "Audit Logs"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["model_name", "created_at"]),
        ]

    def __str__(self):
        return f"[{self.action}] {self.model_name} #{self.object_id} by {self.actor_name}"
