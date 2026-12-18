from django.db import models
from django.utils import timezone
from utils.date import get_today
from utils.validators import cep_validator, cpf_validator, phone_validator

DAY_CHOICES = [
    (0, "Sunday"),
    (1, "Monday"),
    (2, "Tuesday"),
    (3, "Wednesday"),
    (4, "Thursday"),
    (5, "Friday"),
    (6, "Saturday"),
]

LESSONS_PER_DAY = 6


class Subject(models.Model):
    short_name = models.CharField(
        verbose_name="Short name",
        max_length=200,
        unique=True,
        blank=False,
        null=True,
    )

    full_name = models.CharField(
        verbose_name="Full name",
        max_length=200,
        unique=True,
        blank=False,
        null=True,
    )

    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    def __str__(self):
        return self.full_name

    class Meta:
        verbose_name = "Subject"
        verbose_name_plural = "Subjects"


class Itinerary(models.Model):
    full_name = models.CharField(
        verbose_name="Full name",
        max_length=200,
        unique=True,
        blank=False,
        null=True,
    )

    short_name = models.CharField(
        verbose_name="Short name",
        max_length=200,
        unique=True,
        blank=False,
        null=True,
    )

    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    def __str__(self):
        return self.full_name

    class Meta:
        verbose_name = "Itinerary"
        verbose_name_plural = "Itineraries"


class Group(models.Model):
    full_name = models.CharField(
        verbose_name="Full name",
        max_length=200,
        unique=True,
        null=True,
    )

    short_name = models.CharField(
        verbose_name="Short name",
        max_length=200,
        unique=True,
        null=True,
    )

    itinerary = models.ForeignKey(
        "school.Itinerary",
        on_delete=models.SET_NULL,
        verbose_name="Itinerary",
        related_name="group",
        blank=True,
        null=True,
    )

    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    def __str__(self):
        return self.full_name

    class Meta:
        verbose_name = "Group"
        verbose_name_plural = "Groups"


class Professor(models.Model):
    from django.conf import settings

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        verbose_name="User",
        on_delete=models.CASCADE,
        related_name="professor_profile",
    )
    full_name = models.CharField(verbose_name="Full name", max_length=200)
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
    subject = models.ForeignKey(
        "Subject",
        verbose_name="Subject",
        on_delete=models.SET_NULL,
        related_name="professors",
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(
        verbose_name="Created at", default=timezone.now, editable=False
    )

    def __str__(self):
        return self.full_name

    class Meta:
        verbose_name = "Professor"
        verbose_name_plural = "Professors"


class SchoolRecord(models.Model):
    student = models.ForeignKey(
        "students.Student",
        on_delete=models.SET_NULL,
        verbose_name="Student",
        related_name="school_record",
        blank=False,
        null=True,
    )

    description = models.TextField(
        verbose_name="Description",
        blank=False,
        null=True,
    )

    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    class Meta:
        verbose_name = "School Record"
        verbose_name_plural = "School Records"


class Book(models.Model):
    name = models.CharField(
        verbose_name="Name",
        max_length=100,
        blank=False,
        null=True,
    )
    tenant = models.ForeignKey(
        "students.Student",
        on_delete=models.SET_NULL,
        verbose_name="Borrower",
        related_name="alugated_book",
        blank=True,
        null=True,
    )

    author = models.CharField(
        verbose_name="Author",
        max_length=100,
        blank=False,
        null=True,
    )

    summary = models.TextField(
        verbose_name="Summary",
        max_length=200,
        blank=False,
        null=True,
    )

    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    class Meta:
        verbose_name = "Book"
        verbose_name_plural = "Books"


class Lesson(models.Model):
    group = models.ForeignKey(
        "school.Group",
        on_delete=models.SET_NULL,
        verbose_name="Group",
        related_name="lessons",
        null=True,
        blank=False,
    )

    professor = models.ForeignKey(
        "school.Professor",
        on_delete=models.SET_NULL,
        verbose_name="Professor",
        related_name="lessons",
        null=True,
        blank=False,
    )
    subject = models.ForeignKey(
        "school.Subject",
        on_delete=models.SET_NULL,
        verbose_name="Subject",
        related_name="lessons",
        null=True,
        blank=False,
    )
    time = models.IntegerField(
        verbose_name="Period (1 to 6)",
        null=True,
    )
    day = models.IntegerField(
        verbose_name="Day",
        choices=DAY_CHOICES,
        null=True,
    )
    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    def __str__(self):
        return f"{self.professor} - {self.subject} - {self.get_day_display()} - {self.time}"

    class Meta:
        verbose_name = "Lesson"
        verbose_name_plural = "Lessons"


AGENDA_CATEGORY_CHOICES = [
    ("ACTIVITY", "Activity"),
    ("EXAM", "Exam"),
    ("ASSIGNMENT", "Assignment"),
    ("HOLIDAY", "Holiday"),
]


class AgendaItem(models.Model):
    title = models.CharField(verbose_name="Title", max_length=200)
    subject = models.ForeignKey(
        "school.Subject",
        on_delete=models.SET_NULL,
        verbose_name="Subject",
        related_name="agenda_item",
        null=True,
        blank=True,
    )
    category = models.CharField(
        verbose_name="Category",
        max_length=20,
        choices=AGENDA_CATEGORY_CHOICES,
        default="ACTIVITY",
    )
    description = models.TextField(verbose_name="Description", blank=True, null=True)
    date = models.DateField(verbose_name="Date")
    time = models.TimeField(verbose_name="Time", blank=True, null=True)
    attachment = models.FileField(
        verbose_name="Attachment",
        upload_to="agenda/",
        blank=True,
        null=True,
    )
    external_link = models.URLField(
        verbose_name="External link",
        blank=True,
        default="",
    )
    created_at = models.DateTimeField(verbose_name="Created at", auto_now_add=True)
    updated_at = models.DateTimeField(verbose_name="Updated at", auto_now=True)

    class Meta:
        verbose_name = "Agenda Item"
        verbose_name_plural = "Agenda Items"
        ordering = ["date", "time"]

    def __str__(self):
        return self.title


SUBMISSION_STATUS_CHOICES = [
    ("SUBMITTED", "Submitted"),
    ("GRADED", "Graded"),
]


class AssignmentSubmission(models.Model):
    agenda_item = models.ForeignKey(
        AgendaItem,
        on_delete=models.CASCADE,
        verbose_name="Agenda item",
        related_name="submissions",
    )
    student = models.ForeignKey(
        "students.Student",
        on_delete=models.CASCADE,
        verbose_name="Student",
        related_name="assignment_submissions",
    )
    file = models.FileField(
        verbose_name="Submission file",
        upload_to="submissions/",
        blank=True,
        null=True,
    )
    link = models.URLField(verbose_name="Submission link", blank=True, default="")
    notes = models.TextField(verbose_name="Student notes", blank=True, default="")
    status = models.CharField(
        verbose_name="Status",
        max_length=20,
        choices=SUBMISSION_STATUS_CHOICES,
        default="SUBMITTED",
    )
    score = models.FloatField(verbose_name="Score", blank=True, null=True)
    feedback = models.TextField(verbose_name="Teacher feedback", blank=True, default="")
    submitted_at = models.DateTimeField(verbose_name="Submitted at", auto_now_add=True)
    updated_at = models.DateTimeField(verbose_name="Updated at", auto_now=True)

    class Meta:
        verbose_name = "Assignment Submission"
        verbose_name_plural = "Assignment Submissions"
        unique_together = ["agenda_item", "student"]
        ordering = ["-submitted_at"]

    def __str__(self):
        return f"{self.student.full_name} - {self.agenda_item.title}"


class WeeklyLessonPlan(models.Model):
    """Weekly lesson planning for professors"""

    professor = models.ForeignKey(
        "school.Professor",
        on_delete=models.CASCADE,
        verbose_name="Professor",
        related_name="weekly_plans",
    )
    lesson = models.ForeignKey(
        "school.Lesson",
        on_delete=models.CASCADE,
        verbose_name="Lesson",
        related_name="weekly_plans",
    )
    week_start_date = models.DateField(verbose_name="Week start date")
    planning_content = models.TextField(
        verbose_name="Planning content", help_text="Scheduled content for the week"
    )
    objectives = models.TextField(
        verbose_name="Objectives",
        blank=True,
        null=True,
        help_text="Learning objectives for the week",
    )
    resources_needed = models.TextField(
        verbose_name="Resources needed",
        blank=True,
        null=True,
        help_text="Materials and resources needed",
    )
    notes = models.TextField(
        verbose_name="Notes",
        blank=True,
        null=True,
    )
    created_at = models.DateTimeField(verbose_name="Created at", auto_now_add=True)
    updated_at = models.DateTimeField(verbose_name="Updated at", auto_now=True)

    class Meta:
        verbose_name = "Weekly Lesson Plan"
        verbose_name_plural = "Weekly Lesson Plans"
        ordering = ["-week_start_date"]
        unique_together = ["lesson", "week_start_date"]

    def __str__(self):
        return f"{self.professor.full_name} - {self.lesson} - Week of {self.week_start_date}"


class Event(models.Model):
    title = models.CharField(verbose_name="Title", max_length=200)
    description = models.TextField(verbose_name="Description", blank=True, null=True)
    location = models.CharField(
        verbose_name="Location", max_length=200, blank=True, null=True
    )
    start_date = models.DateField(verbose_name="Start date", default=get_today)
    end_date = models.DateField(
        verbose_name="End date",
        default=get_today,
        blank=True,
        null=True,
    )
    start_time = models.TimeField(verbose_name="Start time", blank=True, null=True)
    end_time = models.TimeField(verbose_name="End time", blank=True, null=True)
    allow_registration = models.BooleanField(
        verbose_name="Allow registration",
        default=False,
    )
    max_participants = models.IntegerField(
        verbose_name="Max participants",
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(verbose_name="Created at", auto_now_add=True)
    updated_at = models.DateTimeField(verbose_name="Updated at", auto_now=True)

    class Meta:
        verbose_name = "Event"
        verbose_name_plural = "Events"
        ordering = ["start_date", "start_time"]

    def __str__(self):
        return self.title


class EventRegistration(models.Model):
    event = models.ForeignKey(
        Event,
        on_delete=models.CASCADE,
        verbose_name="Event",
        related_name="registrations",
    )
    student = models.ForeignKey(
        "students.Student",
        on_delete=models.CASCADE,
        verbose_name="Student",
        related_name="event_registrations",
    )
    registration_date = models.DateTimeField(
        verbose_name="Registration date",
        auto_now_add=True,
    )

    class Meta:
        verbose_name = "Event Registration"
        verbose_name_plural = "Event Registrations"
        unique_together = ["event", "student"]

    def __str__(self):
        return f"{self.student.full_name} - {self.event.title}"


ROOM_TYPE_CHOICES = [
    ("CLASSROOM", "Classroom"),
    ("LABORATORY", "Laboratory"),
    ("AUDITORIUM", "Auditorium"),
    ("GYM", "Gym"),
    ("OTHER", "Other"),
]


class Room(models.Model):
    name = models.CharField(verbose_name="Name", max_length=200)
    room_type = models.CharField(
        verbose_name="Type",
        max_length=20,
        choices=ROOM_TYPE_CHOICES,
    )
    capacity = models.IntegerField(verbose_name="Capacity")
    description = models.TextField(
        verbose_name="Description",
        blank=True,
        null=True,
    )
    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    class Meta:
        verbose_name = "Room"
        verbose_name_plural = "Rooms"

    def __str__(self):
        return f"{self.name} ({self.get_room_type_display()})"


class RoomReservation(models.Model):
    room = models.ForeignKey(
        Room,
        on_delete=models.CASCADE,
        verbose_name="Room",
        related_name="reservations",
    )
    reserved_by = models.ForeignKey(
        "school.Professor",
        on_delete=models.CASCADE,
        verbose_name="Reserved by",
        related_name="room_reservations",
    )
    purpose = models.CharField(verbose_name="Purpose", max_length=200)
    date = models.DateField(verbose_name="Date")
    start_time = models.TimeField(verbose_name="Start time")
    end_time = models.TimeField(verbose_name="End time")
    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    class Meta:
        verbose_name = "Room Reservation"
        verbose_name_plural = "Room Reservations"

    def clean(self):
        from django.core.exceptions import ValidationError

        if self.start_time and self.end_time and self.end_time <= self.start_time:
            raise ValidationError("End time must be after start time.")
        if self.room_id and self.date and self.start_time and self.end_time:
            overlapping = RoomReservation.objects.filter(
                room_id=self.room_id,
                date=self.date,
                start_time__lt=self.end_time,
                end_time__gt=self.start_time,
            ).exclude(pk=self.pk)
            if overlapping.exists():
                raise ValidationError(
                    "This room already has a conflicting reservation for this time slot."
                )

    def __str__(self):
        return f"{self.room.name} - {self.date} - {self.reserved_by.full_name}"


NOTIFICATION_TYPE_CHOICES = [
    ("GRADE", "Grade"),
    ("ABSENCE", "Absence"),
    ("WARNING", "Warning"),
    ("SUSPENSION", "Suspension"),
    ("EVENT", "Event"),
    ("ASSIGNMENT", "Assignment"),
    ("EXAM", "Exam"),
    ("PAYMENT", "Payment"),
    ("GENERAL", "General"),
]


class Notification(models.Model):
    from django.conf import settings

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        verbose_name="Recipient",
        related_name="notifications",
    )
    notification_type = models.CharField(
        verbose_name="Type",
        max_length=20,
        choices=NOTIFICATION_TYPE_CHOICES,
    )
    title = models.CharField(verbose_name="Title", max_length=200)
    message = models.TextField(verbose_name="Message")
    read = models.BooleanField(verbose_name="Read", default=False)
    read_at = models.DateTimeField(verbose_name="Read at", blank=True, null=True)
    channels = models.CharField(
        verbose_name="Delivery channels", max_length=100, default="IN_APP"
    )
    requires_confirmation = models.BooleanField(
        verbose_name="Requires read confirmation", default=False
    )
    batch_key = models.CharField(
        verbose_name="Broadcast batch key", max_length=64, blank=True, default=""
    )
    created_at = models.DateTimeField(
        verbose_name="Created at",
        default=timezone.now,
        editable=False,
    )

    class Meta:
        verbose_name = "Notification"
        verbose_name_plural = "Notifications"
        indexes = [
            models.Index(fields=["recipient", "read"]),
            models.Index(fields=["batch_key"]),
        ]
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} - {self.recipient}"


class NotificationPreference(models.Model):
    from django.conf import settings

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        verbose_name="User",
        related_name="notification_preference",
    )
    email_enabled = models.BooleanField(verbose_name="Email channel", default=True)
    web_push_enabled = models.BooleanField(verbose_name="Web Push channel", default=True)
    whatsapp_enabled = models.BooleanField(verbose_name="WhatsApp channel", default=False)
    whatsapp_number = models.CharField(
        verbose_name="WhatsApp number", max_length=20, blank=True, default=""
    )
    notify_grades = models.BooleanField(verbose_name="Grade alerts", default=True)
    notify_absences = models.BooleanField(verbose_name="Absence alerts", default=True)
    notify_occurrences = models.BooleanField(
        verbose_name="Disciplinary alerts", default=True
    )
    notify_agenda = models.BooleanField(verbose_name="Agenda alerts", default=True)
    notify_events = models.BooleanField(verbose_name="Event alerts", default=True)
    updated_at = models.DateTimeField(verbose_name="Updated at", auto_now=True)

    class Meta:
        verbose_name = "Notification Preference"
        verbose_name_plural = "Notification Preferences"

    def __str__(self):
        return f"Preferences - {self.user.email}"


MEETING_STATUS_CHOICES = [
    ("AVAILABLE", "Available"),
    ("BOOKED", "Booked"),
    ("CANCELLED", "Cancelled"),
]


class ParentMeetingSlot(models.Model):
    from django.conf import settings

    host = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        verbose_name="Host",
        related_name="hosted_meeting_slots",
    )
    date = models.DateField(verbose_name="Date")
    start_time = models.TimeField(verbose_name="Start time")
    end_time = models.TimeField(verbose_name="End time")
    location = models.CharField(
        verbose_name="Location", max_length=200, default="Sala da Coordenação"
    )
    booked_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        verbose_name="Booked by",
        related_name="booked_meeting_slots",
    )
    student = models.ForeignKey(
        "students.Student",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        verbose_name="Student",
        related_name="parent_meetings",
    )
    topic = models.TextField(verbose_name="Topic", blank=True, default="")
    status = models.CharField(
        verbose_name="Status",
        max_length=20,
        choices=MEETING_STATUS_CHOICES,
        default="AVAILABLE",
    )
    created_at = models.DateTimeField(verbose_name="Created at", auto_now_add=True)

    class Meta:
        verbose_name = "Parent Meeting Slot"
        verbose_name_plural = "Parent Meeting Slots"
        ordering = ["date", "start_time"]

    def __str__(self):
        return f"Meeting ({self.date} {self.start_time}) - {self.host.name}"


TICKET_CATEGORY_CHOICES = [
    ("DOCUMENT", "Document Request"),
    ("FINANCIAL", "Financial"),
    ("ACADEMIC", "Academic"),
    ("OTHER", "Other"),
]

TICKET_STATUS_CHOICES = [
    ("OPEN", "Open"),
    ("IN_PROGRESS", "In Progress"),
    ("RESOLVED", "Resolved"),
    ("CLOSED", "Closed"),
]


class SupportTicket(models.Model):
    from django.conf import settings

    protocol = models.CharField(
        verbose_name="Protocol", max_length=32, unique=True, blank=True
    )
    requester = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        verbose_name="Requester",
        related_name="support_tickets",
    )
    student = models.ForeignKey(
        "students.Student",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        verbose_name="Student",
        related_name="support_tickets",
    )
    category = models.CharField(
        verbose_name="Category",
        max_length=20,
        choices=TICKET_CATEGORY_CHOICES,
        default="DOCUMENT",
    )
    subject = models.CharField(verbose_name="Subject", max_length=200)
    status = models.CharField(
        verbose_name="Status",
        max_length=20,
        choices=TICKET_STATUS_CHOICES,
        default="OPEN",
    )
    created_at = models.DateTimeField(verbose_name="Created at", auto_now_add=True)
    updated_at = models.DateTimeField(verbose_name="Updated at", auto_now=True)

    class Meta:
        verbose_name = "Support Ticket"
        verbose_name_plural = "Support Tickets"
        ordering = ["-updated_at"]

    def save(self, *args, **kwargs):
        is_new = self.pk is None
        super().save(*args, **kwargs)
        if is_new and not self.protocol:
            year = timezone.localdate().year
            self.protocol = f"SEC-{year}-{self.pk:04d}"
            SupportTicket.objects.filter(pk=self.pk).update(protocol=self.protocol)

    def __str__(self):
        return f"{self.protocol} - {self.subject}"


class SupportTicketMessage(models.Model):
    from django.conf import settings

    ticket = models.ForeignKey(
        SupportTicket,
        on_delete=models.CASCADE,
        verbose_name="Ticket",
        related_name="messages",
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        verbose_name="Sender",
    )
    body = models.TextField(verbose_name="Message")
    created_at = models.DateTimeField(verbose_name="Created at", auto_now_add=True)

    class Meta:
        verbose_name = "Support Ticket Message"
        verbose_name_plural = "Support Ticket Messages"
        ordering = ["created_at"]

    def __str__(self):
        return f"Message on {self.ticket.protocol} by {self.sender.name}"
