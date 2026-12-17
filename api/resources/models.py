from django.db import models
from django.utils import timezone
from utils.date import get_today

RESOURCE_TYPE_CHOICES = [
    ("COMPUTER", "Computer"),
    ("BOOK", "Book"),
    ("EQUIPMENT", "Equipment"),
    ("OTHER", "Other"),
]

RESOURCE_STATUS_CHOICES = [
    ("AVAILABLE", "Available"),
    ("IN_USE", "In use"),
    ("MAINTENANCE", "Maintenance"),
    ("UNAVAILABLE", "Unavailable"),
]


class Resource(models.Model):
    name = models.CharField(verbose_name="Name", max_length=200)
    resource_type = models.CharField(
        verbose_name="Type",
        max_length=20,
        choices=RESOURCE_TYPE_CHOICES,
    )
    description = models.TextField(
        verbose_name="Description",
        blank=True,
        null=True,
    )
    status = models.CharField(
        verbose_name="Status",
        max_length=20,
        choices=RESOURCE_STATUS_CHOICES,
        default="AVAILABLE",
    )
    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    class Meta:
        verbose_name = "Resource"
        verbose_name_plural = "Resources"

    def __str__(self):
        return f"{self.name} ({self.get_resource_type_display()})"


class ResourceLoan(models.Model):
    resource = models.ForeignKey(
        Resource,
        on_delete=models.CASCADE,
        verbose_name="Resource",
        related_name="loans",
    )
    student = models.ForeignKey(
        "students.Student",
        on_delete=models.CASCADE,
        verbose_name="Student",
        related_name="resource_loans",
    )
    loan_date = models.DateField(verbose_name="Loan date", default=get_today)
    return_date = models.DateField(
        verbose_name="Expected return date",
    )
    actual_return_date = models.DateField(
        verbose_name="Actual return date",
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    class Meta:
        verbose_name = "Resource Loan"
        verbose_name_plural = "Resource Loans"

    def __str__(self):
        return f"{self.resource.name} - {self.student.full_name}"
