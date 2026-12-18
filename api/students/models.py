from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone
from utils.date import get_current_year, get_today
from utils.validators import cep_validator, cpf_validator, phone_validator

BIMESTER_CHOICES = [
    ("1B", "1st Bimester"),
    ("2B", "2nd Bimester"),
    ("3B", "3rd Bimester"),
    ("4B", "4th Bimester"),
]


class Student(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        verbose_name="User",
        on_delete=models.CASCADE,
        related_name="student_profile",
    )
    full_name = models.CharField(verbose_name="Full name", max_length=200)
    registration_number = models.CharField(
        verbose_name="Registration number", max_length=6, unique=True
    )
    phone_number = models.CharField(
        verbose_name="Phone (XX) XXXXX-XXXX",
        max_length=15,
        validators=[phone_validator],
    )
    cpf = models.CharField(
        verbose_name="CPF", max_length=11, unique=True, validators=[cpf_validator]
    )
    birthday = models.DateField(verbose_name="Date of birth")
    address = models.CharField(
        verbose_name="ZIP code", max_length=100, validators=[cep_validator]
    )
    group = models.ForeignKey(
        "school.Group",
        verbose_name="Group",
        on_delete=models.SET_NULL,
        related_name="students",
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(
        verbose_name="Created at", default=timezone.now, editable=False
    )

    def __str__(self):
        return self.full_name

    class Meta:
        verbose_name = "Student"
        verbose_name_plural = "Students"


class Guardian(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        verbose_name="User",
        on_delete=models.CASCADE,
        related_name="guardian_profile",
    )
    full_name = models.CharField(verbose_name="Full name", max_length=200)
    student = models.ForeignKey(
        Student,
        verbose_name="Student",
        on_delete=models.SET_NULL,
        related_name="guardians",
        null=True,
        blank=True,
    )
    phone_number = models.CharField(
        verbose_name="Phone (XX) XXXXX-XXXX",
        max_length=15,
        validators=[phone_validator],
    )
    cpf = models.CharField(
        verbose_name="CPF", max_length=11, unique=True, validators=[cpf_validator]
    )
    birthday = models.DateField(verbose_name="Date of birth")
    address = models.CharField(
        verbose_name="ZIP code", max_length=100, validators=[cep_validator]
    )
    created_at = models.DateTimeField(
        verbose_name="Created at", default=timezone.now, editable=False
    )

    def __str__(self):
        return self.full_name

    class Meta:
        verbose_name = "Guardian"
        verbose_name_plural = "Guardians"


class Contract(models.Model):
    guardian = models.ForeignKey(
        Guardian,
        on_delete=models.SET_NULL,
        verbose_name="Guardian",
        related_name="contract",
        blank=False,
        null=True,
    )

    student = models.ForeignKey(
        Student,
        on_delete=models.SET_NULL,
        verbose_name="Student",
        related_name="contract",
        blank=False,
        null=True,
    )

    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    def __str__(self):
        guardian_name = (
            self.guardian.full_name.upper() if self.guardian else "NO GUARDIAN"
        )
        student_name = self.student.full_name.upper() if self.student else "NO STUDENT"
        return f"Contract: {guardian_name} and {student_name}"

    class Meta:
        verbose_name = "Contract"
        verbose_name_plural = "Contracts"


class Grade(models.Model):
    student = models.ForeignKey(
        Student,
        on_delete=models.SET_NULL,
        verbose_name="Student",
        related_name="grade",
        blank=False,
        null=True,
    )

    subject = models.ForeignKey(
        "school.Subject",
        on_delete=models.SET_NULL,
        verbose_name="Subject",
        related_name="grade",
        blank=False,
        null=True,
    )

    year = models.IntegerField(
        verbose_name="Year", blank=False, null=True, default=get_current_year
    )

    bimester = models.CharField(
        verbose_name="Bimester",
        max_length=20,
        choices=BIMESTER_CHOICES,
        blank=False,
        null=True,
    )

    value = models.FloatField(
        verbose_name="Value",
        blank=False,
        null=True,
        validators=[MinValueValidator(0.0), MaxValueValidator(10.0)],
    )

    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    def __str__(self):
        if self.student:
            return f"{self.student.full_name}'s Grade"
        return "Grade (no student)"

    class Meta:
        verbose_name = "Grade"
        verbose_name_plural = "Grades"
        unique_together = ["student", "subject", "year", "bimester"]
        indexes = [
            models.Index(fields=["student", "year"]),
        ]


class Presence(models.Model):
    student = models.ForeignKey(
        Student,
        on_delete=models.SET_NULL,
        verbose_name="Student",
        related_name="presence",
        blank=False,
        null=True,
    )
    date = models.DateField(verbose_name="Date", default=get_today)
    presence = models.BooleanField(verbose_name="Present")
    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    def __str__(self):
        return f"Presence_{self.student}"

    class Meta:
        verbose_name = "Presence"
        verbose_name_plural = "Presences"
        unique_together = ["student", "date"]
        indexes = [
            models.Index(fields=["student", "date"]),
        ]


class Warning(models.Model):
    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        verbose_name="Student",
        related_name="warnings",
    )
    reason = models.TextField(verbose_name="Reason")
    date = models.DateField(verbose_name="Date", default=get_today)
    issued_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        verbose_name="Issued by",
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    def __str__(self):
        return f"Warning - {self.student.full_name} - {self.date}"

    class Meta:
        verbose_name = "Warning"
        verbose_name_plural = "Warnings"


class Suspension(models.Model):
    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        verbose_name="Student",
        related_name="suspensions",
    )
    reason = models.TextField(verbose_name="Reason")
    start_date = models.DateField(verbose_name="Start date", default=get_today)
    end_date = models.DateField(verbose_name="End date")
    issued_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        verbose_name="Issued by",
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    def __str__(self):
        return f"Suspension - {self.student.full_name} - {self.start_date} to {self.end_date}"

    class Meta:
        verbose_name = "Suspension"
        verbose_name_plural = "Suspensions"


PAYMENT_STATUS_CHOICES = [
    ("PENDING", "Pending"),
    ("PAID", "Paid"),
    ("OVERDUE", "Overdue"),
    ("CANCELLED", "Cancelled"),
]

PAYMENT_METHOD_CHOICES = [
    ("PIX", "Pix"),
    ("BOLETO", "Boleto"),
    ("CARD", "Card"),
    ("CASH", "Cash"),
]


class Tuition(models.Model):
    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        verbose_name="Student",
        related_name="tuitions",
    )
    amount = models.DecimalField(
        verbose_name="Amount",
        max_digits=10,
        decimal_places=2,
    )
    due_date = models.DateField(verbose_name="Due date")
    payment_date = models.DateField(
        verbose_name="Payment date",
        null=True,
        blank=True,
    )
    status = models.CharField(
        verbose_name="Status",
        max_length=20,
        choices=PAYMENT_STATUS_CHOICES,
        default="PENDING",
    )
    payment_method = models.CharField(
        verbose_name="Payment method",
        max_length=20,
        choices=PAYMENT_METHOD_CHOICES,
        blank=True,
        default="",
    )
    transaction_code = models.CharField(
        verbose_name="Transaction code",
        max_length=120,
        blank=True,
        default="",
    )
    receipt_code = models.CharField(
        verbose_name="Receipt code",
        max_length=64,
        blank=True,
        default="",
    )
    reference_month = models.DateField(verbose_name="Reference month")
    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    def __str__(self):
        return f"Tuition - {self.student.full_name} - {self.reference_month}"

    class Meta:
        verbose_name = "Tuition"
        verbose_name_plural = "Tuitions"
        indexes = [
            models.Index(fields=["student", "status"]),
            models.Index(fields=["due_date"]),
        ]


ENROLLMENT_STATUS_CHOICES = [
    ("PENDING", "Pending"),
    ("APPROVED", "Approved"),
    ("REJECTED", "Rejected"),
]


class Enrollment(models.Model):
    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        verbose_name="Student",
        related_name="enrollments",
    )
    group = models.ForeignKey(
        "school.Group",
        on_delete=models.CASCADE,
        verbose_name="Group",
    )
    year = models.IntegerField(
        verbose_name="Year",
        default=get_current_year,
    )
    status = models.CharField(
        verbose_name="Status",
        max_length=20,
        choices=ENROLLMENT_STATUS_CHOICES,
        default="PENDING",
    )
    enrollment_date = models.DateField(
        verbose_name="Enrollment date",
        default=get_today,
    )
    is_reenrollment = models.BooleanField(
        verbose_name="Is re-enrollment",
        default=False,
    )
    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    def __str__(self):
        return f"Enrollment - {self.student.full_name} - {self.year}"

    class Meta:
        verbose_name = "Enrollment"
        verbose_name_plural = "Enrollments"


ENROLLMENT_DOCUMENT_TYPE_CHOICES = [
    ("RG", "ID Document (RG)"),
    ("RESIDENCE_PROOF", "Proof of Residence"),
    ("ACADEMIC_HISTORY", "Academic History"),
    ("OTHER", "Other"),
]


class EnrollmentDocument(models.Model):
    enrollment = models.ForeignKey(
        Enrollment,
        on_delete=models.CASCADE,
        verbose_name="Enrollment",
        related_name="documents",
    )
    document_type = models.CharField(
        verbose_name="Document type",
        max_length=30,
        choices=ENROLLMENT_DOCUMENT_TYPE_CHOICES,
    )
    file = models.FileField(
        verbose_name="Document file",
        upload_to="enrollments/",
    )
    uploaded_at = models.DateTimeField(
        verbose_name="Uploaded at",
        auto_now_add=True,
    )

    class Meta:
        verbose_name = "Enrollment Document"
        verbose_name_plural = "Enrollment Documents"
        ordering = ["-uploaded_at"]

    def __str__(self):
        return f"{self.get_document_type_display()} - Enrollment #{self.enrollment_id}"


JUSTIFICATION_STATUS_CHOICES = [
    ("PENDING", "Pending"),
    ("APPROVED", "Approved"),
    ("REJECTED", "Rejected"),
]


class AbsenceJustification(models.Model):
    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        verbose_name="Student",
        related_name="absence_justifications",
    )
    date = models.DateField(verbose_name="Absence date")
    reason = models.TextField(verbose_name="Reason")
    attachment = models.FileField(
        verbose_name="Medical note or attachment",
        upload_to="justifications/",
        blank=True,
        null=True,
    )
    status = models.CharField(
        verbose_name="Status",
        max_length=20,
        choices=JUSTIFICATION_STATUS_CHOICES,
        default="PENDING",
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        verbose_name="Reviewed by",
        related_name="reviewed_justifications",
    )
    review_notes = models.TextField(
        verbose_name="Review notes", blank=True, default=""
    )
    created_at = models.DateTimeField(verbose_name="Created at", auto_now_add=True)

    class Meta:
        verbose_name = "Absence Justification"
        verbose_name_plural = "Absence Justifications"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Justification - {self.student.full_name} - {self.date}"


DECLARATION_TYPE_CHOICES = [
    ("ENROLLMENT", "Enrollment Certificate"),
    ("ATTENDANCE", "Attendance Certificate"),
    ("ANNUAL_CLEARANCE", "Annual Financial Clearance"),
]


class IssuedDeclaration(models.Model):
    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        verbose_name="Student",
        related_name="declarations",
    )
    declaration_type = models.CharField(
        verbose_name="Declaration type",
        max_length=30,
        choices=DECLARATION_TYPE_CHOICES,
    )
    verification_hash = models.CharField(
        verbose_name="Verification hash",
        max_length=64,
        unique=True,
    )
    issued_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        verbose_name="Issued by",
    )
    issued_at = models.DateTimeField(verbose_name="Issued at", auto_now_add=True)
    metadata = models.JSONField(verbose_name="Snapshot metadata", default=dict, blank=True)

    class Meta:
        verbose_name = "Issued Declaration"
        verbose_name_plural = "Issued Declarations"
        ordering = ["-issued_at"]

    def __str__(self):
        return f"{self.declaration_type} - {self.student.full_name} ({self.verification_hash[:8]})"
