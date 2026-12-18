import uuid

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.db.models import Count
from django.utils import timezone
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from resources.models import Resource
from school.scope import (
    assert_professor_scope,
    get_professor_scope,
    is_strict_professor,
)
from school.signals import dispatch_bulk_notifications
from students.models import Guardian, Student
from users.permissions import IsProfessor, IsStaff
from utils.date import get_day_name
from utils.reports import (
    generate_efficiency_analysis,
    generate_group_performance_report,
)

from .models import (
    LESSONS_PER_DAY,
    AgendaItem,
    AssignmentSubmission,
    Book,
    Event,
    EventRegistration,
    Group,
    Itinerary,
    Lesson,
    Notification,
    NotificationPreference,
    ParentMeetingSlot,
    Professor,
    Room,
    RoomReservation,
    SchoolRecord,
    Subject,
    SupportTicket,
    SupportTicketMessage,
    WeeklyLessonPlan,
)
from .serializers import (
    AgendaItemSerializer,
    AssignmentSubmissionSerializer,
    BookSerializer,
    EventRegistrationSerializer,
    EventSerializer,
    GroupSerializer,
    ItinerarySerializer,
    LessonSerializer,
    NotificationPreferenceSerializer,
    NotificationSerializer,
    ParentMeetingSlotSerializer,
    ProfessorSerializer,
    RoomReservationSerializer,
    RoomSerializer,
    SchoolRecordSerializer,
    SubjectSerializer,
    SupportTicketMessageSerializer,
    SupportTicketSerializer,
    WeeklyLessonPlanSerializer,
)


class ProfessorViewSet(viewsets.ModelViewSet):
    queryset = (
        Professor.objects.select_related("subject", "user").all().order_by("full_name")
    )
    serializer_class = ProfessorSerializer
    permission_classes = [IsStaff]
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "full_name",
        "phone_number",
        "user__email",
        "cpf",
        "birthday",
        "address",
        "subject__full_name",
        "subject__short_name",
    ]


class SubjectViewSet(viewsets.ModelViewSet):
    queryset = Subject.objects.all().order_by("full_name")
    serializer_class = SubjectSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ["full_name", "short_name", "created_at"]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsStaff]
        return super().get_permissions()

    def get_queryset(self):
        qs = super().get_queryset()
        if is_strict_professor(self.request.user):
            _, subject_ids = get_professor_scope(self.request.user)
            return qs.filter(id__in=subject_ids)
        return qs


class ItineraryViewSet(viewsets.ModelViewSet):
    queryset = Itinerary.objects.all().order_by("full_name")
    serializer_class = ItinerarySerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ["full_name", "short_name", "created_at"]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsStaff]
        return super().get_permissions()


class GroupViewSet(viewsets.ModelViewSet):
    queryset = Group.objects.select_related("itinerary").all().order_by("full_name")
    serializer_class = GroupSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "full_name",
        "short_name",
        "itinerary__full_name",
        "itinerary__short_name",
        "created_at",
    ]

    def get_permissions(self):
        if self.action in [
            "list",
            "retrieve",
            "get_lessons",
        ]:
            self.permission_classes = [IsAuthenticated]
        elif self.action in ["performance_report", "efficiency_analysis"]:
            self.permission_classes = [IsProfessor]
        else:
            self.permission_classes = [IsStaff]
        return super().get_permissions()

    def get_queryset(self):
        qs = super().get_queryset()
        if is_strict_professor(self.request.user):
            group_ids, _ = get_professor_scope(self.request.user)
            return qs.filter(id__in=group_ids)
        return qs

    @action(detail=True, methods=["get"], url_path="get-lessons")
    def get_lessons(self, request, pk=None):
        group = self.get_object()
        group_lessons = Lesson.objects.filter(group=group).select_related(
            "group", "professor", "subject"
        )
        lessons_map = {}
        for lesson in group_lessons:
            if (lesson.day, lesson.time) not in lessons_map:
                lessons_map[(lesson.day, lesson.time)] = LessonSerializer(lesson).data

        week_lessons = []
        for day in range(7):
            day_lessons = [
                lessons_map.get((day, time + 1)) for time in range(LESSONS_PER_DAY)
            ]
            week_lessons.append({"day": get_day_name(day), "lessons": day_lessons})

        return Response(week_lessons)

    @action(detail=True, methods=["get"], url_path="performance-report")
    def performance_report(self, request, pk=None):
        """Generate performance report for group"""
        group = self.get_object()
        report = generate_group_performance_report(group)
        return Response(report)

    @action(detail=True, methods=["get"], url_path="efficiency-analysis")
    def efficiency_analysis(self, request, pk=None):
        """Generate efficiency analysis (approval and dropout rates) for group"""
        group = self.get_object()
        year = request.query_params.get("year", None)
        if year is not None:
            try:
                year = int(year)
            except (ValueError, TypeError):
                return Response(
                    {"error": "Invalid year parameter"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        analysis = generate_efficiency_analysis(group, year)
        return Response(analysis)


class SchoolRecordViewSet(viewsets.ModelViewSet):
    queryset = (
        SchoolRecord.objects.select_related("student").all().order_by("-created_at")
    )
    serializer_class = SchoolRecordSerializer
    permission_classes = [IsStaff]
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "student__full_name",
        "student__registration_number",
        "description",
        "created_at",
    ]


class BookViewSet(viewsets.ModelViewSet):
    queryset = Book.objects.select_related("tenant").all().order_by("name")
    serializer_class = BookSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "name",
        "tenant__full_name",
        "tenant__registration_number",
        "author",
        "summary",
        "created_at",
    ]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsStaff]
        return super().get_permissions()


class LessonViewSet(viewsets.ModelViewSet):
    queryset = (
        Lesson.objects.select_related("group", "professor", "subject")
        .all()
        .order_by("day", "time")
    )
    serializer_class = LessonSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "group__full_name",
        "group__short_name",
        "professor__full_name",
        "professor__user__email",
        "subject__full_name",
        "subject__short_name",
        "time",
        "day",
        "created_at",
    ]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsStaff]
        return super().get_permissions()

    def get_queryset(self):
        qs = super().get_queryset()
        if is_strict_professor(self.request.user):
            return qs.filter(professor__user=self.request.user)
        return qs


class AgendaItemViewSet(viewsets.ModelViewSet):
    queryset = (
        AgendaItem.objects.select_related("subject")
        .annotate(submissions_count_annotated=Count("submissions"))
        .all()
        .order_by("-date", "-time")
    )
    serializer_class = AgendaItemSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ["title", "description", "date"]

    def get_permissions(self):
        if self.action in ["list", "retrieve", "get_pendents"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsProfessor]
        return super().get_permissions()

    def perform_create(self, serializer):
        subject = serializer.validated_data.get("subject")
        if is_strict_professor(self.request.user) and subject is not None:
            assert_professor_scope(self.request.user, subject_id=subject.id)
        serializer.save()

    def perform_update(self, serializer):
        subject = serializer.validated_data.get("subject", serializer.instance.subject)
        if is_strict_professor(self.request.user) and subject is not None:
            assert_professor_scope(self.request.user, subject_id=subject.id)
        serializer.save()

    @action(detail=False, methods=["get"], url_path="pendents")
    def get_pendents(self, request):
        pendents = (
            self.get_queryset()
            .filter(date__gte=timezone.now().date())
            .order_by("date", "time")
        )
        serializer = self.get_serializer(pendents, many=True)
        return Response(serializer.data)


class AssignmentSubmissionViewSet(viewsets.ModelViewSet):
    queryset = (
        AssignmentSubmission.objects.select_related("agenda_item", "student")
        .all()
        .order_by("-submitted_at")
    )
    serializer_class = AssignmentSubmissionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        agenda_item_id = self.request.query_params.get("agenda_item")
        if agenda_item_id:
            qs = qs.filter(agenda_item_id=agenda_item_id)

        if user.is_staff or user.is_superuser:
            return qs
        if is_strict_professor(user):
            group_ids, _ = get_professor_scope(user)
            return qs.filter(student__group_id__in=group_ids)
        role = getattr(user, "role", None)
        if role == "STUDENT":
            return qs.filter(student__user=user)
        if role == "GUARDIAN":
            return qs.filter(student__guardians__user=user).distinct()
        return qs.none()

    def perform_create(self, serializer):
        user = self.request.user
        if getattr(user, "role", None) == "STUDENT":
            student = getattr(user, "student_profile", None)
            if not student:
                raise PermissionDenied("Student profile not found.")
            agenda_item = serializer.validated_data["agenda_item"]
            existing = AssignmentSubmission.objects.filter(
                agenda_item=agenda_item, student=student
            ).first()
            if existing:
                for field in ("file", "link", "notes"):
                    if field in serializer.validated_data:
                        setattr(existing, field, serializer.validated_data[field])
                existing.save()
                serializer.instance = existing
                return
            serializer.save(student=student, status="SUBMITTED")
            return
        if not (user.is_staff or user.is_superuser):
            raise PermissionDenied("Only students or staff can create submissions.")
        serializer.save()

    def perform_update(self, serializer):
        user = self.request.user
        if user.is_staff or user.is_superuser or getattr(user, "role", None) == "PROFESSOR":
            status_val = serializer.validated_data.get("status")
            if serializer.validated_data.get("score") is not None and not status_val:
                serializer.save(status="GRADED")
            else:
                serializer.save()
            return
        if getattr(user, "role", None) == "STUDENT" and serializer.instance.student.user_id == user.id:
            serializer.save(
                status=serializer.instance.status,
                score=serializer.instance.score,
                feedback=serializer.instance.feedback,
            )
            return
        raise PermissionDenied("Not authorized to update this submission.")


class WeeklyLessonPlanViewSet(viewsets.ModelViewSet):
    queryset = (
        WeeklyLessonPlan.objects.select_related(
            "professor",
            "lesson",
            "lesson__group",
            "lesson__professor",
            "lesson__subject",
        )
        .all()
        .order_by("-week_start_date")
    )
    serializer_class = WeeklyLessonPlanSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "professor__full_name",
        "lesson__subject__full_name",
        "lesson__group__full_name",
        "week_start_date",
        "planning_content",
    ]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsProfessor]
        return super().get_permissions()

    def get_queryset(self):
        """Filter plans for the authenticated user based on role."""
        queryset = super().get_queryset()
        user = self.request.user

        if user.is_staff or user.is_superuser:
            return queryset
        if getattr(user, "role", None) == "PROFESSOR":
            return queryset.filter(professor__user=user)
        return queryset.none()

    def perform_create(self, serializer):
        user = self.request.user
        if user.is_staff or user.is_superuser:
            serializer.save()
            return
        professor = getattr(user, "professor_profile", None)
        if not professor:
            raise PermissionDenied("Professor profile not found.")
        serializer.save(professor=professor)

    def perform_update(self, serializer):
        user = self.request.user
        if not (user.is_staff or user.is_superuser):
            if serializer.instance.professor.user_id != user.id:
                raise PermissionDenied("You can only modify your own lesson plans.")
            serializer.save(professor=serializer.instance.professor)
            return
        serializer.save()

    def perform_destroy(self, instance):
        user = self.request.user
        if not (user.is_staff or user.is_superuser):
            if instance.professor.user_id != user.id:
                raise PermissionDenied("You can only delete your own lesson plans.")
        instance.delete()


class EventViewSet(viewsets.ModelViewSet):
    queryset = (
        Event.objects.annotate(registrations_count_annotated=Count("registrations"))
        .all()
        .order_by("-start_date", "-start_time")
    )
    serializer_class = EventSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ["title", "description", "location", "start_date"]

    def get_permissions(self):
        if self.action in ["list", "retrieve", "get_pendents", "register", "unregister"]:
            self.permission_classes = [IsAuthenticated]
        elif self.action == "participants":
            self.permission_classes = [IsProfessor]
        else:
            self.permission_classes = [IsStaff]
        return super().get_permissions()

    @action(detail=False, methods=["get"], url_path="pendents")
    def get_pendents(self, request):
        pendents = (
            self.get_queryset()
            .filter(start_date__gte=timezone.now().date())
            .order_by("start_date", "start_time")
        )
        serializer = self.get_serializer(pendents, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["post"], url_path="register")
    def register(self, request, pk=None):
        """Register student in event"""
        event = self.get_object()
        student = (
            getattr(request.user, "student_profile", None)
            if getattr(request.user, "role", None) == "STUDENT"
            else None
        )

        if not student:
            return Response(
                {"error": "Only students can register for events"},
                status=status.HTTP_403_FORBIDDEN,
            )

        if not event.allow_registration:
            return Response(
                {"error": "This event does not allow registration"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if (
            event.max_participants
            and event.registrations.count() >= event.max_participants
        ):
            return Response(
                {"error": "Event is full"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        _, created = EventRegistration.objects.get_or_create(
            event=event, student=student
        )

        if created:
            return Response(
                {"message": "Successfully registered for event"},
                status=status.HTTP_201_CREATED,
            )
        else:
            return Response(
                {"message": "Already registered for this event"},
                status=status.HTTP_200_OK,
            )

    @action(detail=True, methods=["post"], url_path="unregister")
    def unregister(self, request, pk=None):
        """Cancel student registration for an event"""
        event = self.get_object()
        student = (
            getattr(request.user, "student_profile", None)
            if getattr(request.user, "role", None) == "STUDENT"
            else None
        )
        if not student:
            return Response(
                {"error": "Only students can cancel their event registration"},
                status=status.HTTP_403_FORBIDDEN,
            )
        deleted, _ = EventRegistration.objects.filter(
            event=event, student=student
        ).delete()
        if deleted:
            return Response({"message": "Registration cancelled"})
        return Response(
            {"error": "Registration not found"}, status=status.HTTP_404_NOT_FOUND
        )

    @action(detail=True, methods=["get"], url_path="participants")
    def participants(self, request, pk=None):
        """List students registered for this event"""
        event = self.get_object()
        regs = event.registrations.select_related("student", "student__group").order_by(
            "student__full_name"
        )
        if is_strict_professor(request.user):
            group_ids, _ = get_professor_scope(request.user)
            regs = regs.filter(student__group_id__in=group_ids)
        data = [
            {
                "id": reg.id,
                "student_id": reg.student_id,
                "student_name": reg.student.full_name,
                "registration_number": reg.student.registration_number,
                "group": reg.student.group.full_name if reg.student.group else None,
                "registration_date": reg.registration_date.isoformat(),
            }
            for reg in regs
        ]
        return Response(data)


class EventRegistrationViewSet(viewsets.ModelViewSet):
    queryset = (
        EventRegistration.objects.select_related("event", "student")
        .all()
        .order_by("-registration_date")
    )
    serializer_class = EventRegistrationSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "event__title",
        "student__full_name",
        "student__registration_number",
    ]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsStaff]
        return super().get_permissions()

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if user.is_staff or user.is_superuser:
            return queryset
        if is_strict_professor(user):
            group_ids, _ = get_professor_scope(user)
            return queryset.filter(student__group_id__in=group_ids)
        if getattr(user, "role", None) == "STUDENT":
            return queryset.filter(student__user=user)
        if getattr(user, "role", None) == "GUARDIAN":
            return queryset.filter(student__guardians__user=user).distinct()
        return queryset.none()


class RoomViewSet(viewsets.ModelViewSet):
    queryset = Room.objects.all().order_by("name")
    serializer_class = RoomSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ["name", "room_type", "capacity"]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsStaff]
        return super().get_permissions()


class RoomReservationViewSet(viewsets.ModelViewSet):
    queryset = (
        RoomReservation.objects.select_related("room", "reserved_by")
        .all()
        .order_by("-date", "-start_time")
    )
    serializer_class = RoomReservationSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "room__name",
        "reserved_by__full_name",
        "purpose",
        "date",
    ]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsProfessor]
        return super().get_permissions()

    def perform_create(self, serializer):
        user = self.request.user
        if user.is_staff or user.is_superuser:
            serializer.save()
            return
        professor = getattr(user, "professor_profile", None)
        if not professor:
            raise PermissionDenied("Professor profile not found.")
        serializer.save(reserved_by=professor)

    def perform_update(self, serializer):
        user = self.request.user
        if not (user.is_staff or user.is_superuser):
            if serializer.instance.reserved_by.user_id != user.id:
                raise PermissionDenied("You can only modify your own room reservations.")
            serializer.save(reserved_by=serializer.instance.reserved_by)
            return
        serializer.save()

    def perform_destroy(self, instance):
        user = self.request.user
        if not (user.is_staff or user.is_superuser):
            if instance.reserved_by.user_id != user.id:
                raise PermissionDenied("You can only delete your own room reservations.")
        instance.delete()


class NotificationViewSet(viewsets.ModelViewSet):
    queryset = (
        Notification.objects.select_related("recipient").all().order_by("-created_at")
    )
    serializer_class = NotificationSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ["title", "message", "notification_type"]

    def get_permissions(self):
        if self.action in [
            "list",
            "retrieve",
            "mark_read",
            "mark_all_read",
            "preferences",
        ]:
            self.permission_classes = [IsAuthenticated]
        elif self.action in ["send_announcement", "read_receipts"]:
            self.permission_classes = [IsProfessor]
        else:
            self.permission_classes = [IsStaff]
        return super().get_permissions()

    def get_queryset(self):
        """Users can only see their own notifications"""
        queryset = super().get_queryset()
        if self.request.user.is_staff or self.request.user.is_superuser:
            return queryset
        return queryset.filter(recipient=self.request.user)

    @action(detail=True, methods=["post"], url_path="mark-read")
    def mark_read(self, request, pk=None):
        """Mark notification as read with confirmation timestamp"""
        notification = self.get_object()
        notification.read = True
        if notification.read_at is None:
            notification.read_at = timezone.now()
        notification.save(update_fields=["read", "read_at"])
        return Response(
            {
                "message": "Notification marked as read",
                "read_at": notification.read_at.isoformat(),
            }
        )

    @action(detail=False, methods=["post"], url_path="mark-all-read")
    def mark_all_read(self, request):
        """Mark all user notifications as read"""
        Notification.objects.filter(recipient=request.user, read=False).update(
            read=True, read_at=timezone.now()
        )
        return Response({"message": "All notifications marked as read"})

    @action(
        detail=False,
        methods=["post"],
        url_path="send",
        permission_classes=[IsProfessor],
    )
    def send_announcement(self, request):
        """Send manual announcement to guardians, students, or a specific group."""
        title = str(request.data.get("title", "")).strip()
        message = str(request.data.get("message", "")).strip()
        target = str(request.data.get("target", "ALL_GUARDIANS")).upper()
        notification_type = str(request.data.get("notification_type", "GENERAL")).upper()
        requires_confirmation = bool(request.data.get("requires_confirmation", True))
        group_id = request.data.get("group_id")

        if not title or not message:
            return Response(
                {"error": "Title and message are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        User = get_user_model()
        recipients = []
        if target == "ALL_GUARDIANS":
            recipients = list(User.objects.filter(role=User.Role.GUARDIAN, is_active=True))
        elif target == "ALL_STUDENTS":
            recipients = list(User.objects.filter(role=User.Role.STUDENT, is_active=True))
        elif target == "GROUP" and group_id:
            if is_strict_professor(request.user):
                group_ids, _ = get_professor_scope(request.user)
                if not str(group_id).isdigit() or int(group_id) not in group_ids:
                    raise PermissionDenied(
                        "You can only send group announcements to your own groups."
                    )
            students = Student.objects.filter(group_id=group_id).select_related("user")
            guardians = Guardian.objects.filter(student__group_id=group_id).select_related("user")
            seen: set[int] = set()
            for obj in [*students, *guardians]:
                if obj.user_id not in seen:
                    seen.add(obj.user_id)
                    recipients.append(obj.user)
        else:
            recipients = list(
                User.objects.filter(
                    role__in=[User.Role.GUARDIAN, User.Role.STUDENT], is_active=True
                )
            )

        batch_key = uuid.uuid4().hex[:16]
        created = dispatch_bulk_notifications(
            recipients,
            notification_type=notification_type,
            title=title,
            message=message,
            requires_confirmation=requires_confirmation,
            batch_key=batch_key,
        )

        return Response(
            {
                "batch_key": batch_key,
                "sent_count": len(created),
                "title": title,
            },
            status=status.HTTP_201_CREATED,
        )

    @action(
        detail=False,
        methods=["get"],
        url_path="read-receipts",
        permission_classes=[IsProfessor],
    )
    def read_receipts(self, request):
        """Return read confirmation summary grouped by broadcast batch_key (latest batches)."""
        raw_limit = request.query_params.get("limit", "50")
        try:
            limit = min(max(int(raw_limit), 1), 200)
        except (ValueError, TypeError):
            limit = 50

        recent_batch_keys = list(
            Notification.objects.exclude(batch_key="")
            .order_by("-created_at")
            .values_list("batch_key", flat=True)
            .distinct()[:limit]
        )
        qs = (
            Notification.objects.filter(batch_key__in=recent_batch_keys)
            .select_related("recipient")
            .order_by("-created_at")
        )
        batches: dict[str, dict] = {}
        for notif in qs:
            entry = batches.setdefault(
                notif.batch_key,
                {
                    "batch_key": notif.batch_key,
                    "title": notif.title,
                    "notification_type": notif.notification_type,
                    "requires_confirmation": notif.requires_confirmation,
                    "created_at": notif.created_at.isoformat(),
                    "total_recipients": 0,
                    "read_count": 0,
                    "recipients": [],
                },
            )
            entry["total_recipients"] += 1
            if notif.read:
                entry["read_count"] += 1
            entry["recipients"].append(
                {
                    "name": notif.recipient.name,
                    "email": notif.recipient.email,
                    "role": notif.recipient.role,
                    "read": notif.read,
                    "read_at": notif.read_at.isoformat() if notif.read_at else None,
                }
            )
        return Response(list(batches.values()))

    @action(detail=False, methods=["get", "patch"], url_path="preferences")
    def preferences(self, request):
        """Get or update multichannel notification preferences for the current user."""
        pref, _ = NotificationPreference.objects.get_or_create(user=request.user)
        if request.method == "GET":
            return Response(NotificationPreferenceSerializer(pref).data)
        serializer = NotificationPreferenceSerializer(
            pref, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    @action(
        detail=False,
        methods=["post"],
        url_path="dispatch-alerts",
        permission_classes=[IsStaff],
    )
    def dispatch_alerts(self, request):
        """Trigger automated absence/grade/tuition alert dispatch on demand."""
        call_command("send_notifications")
        return Response({"status": "Alert notifications dispatched successfully."})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def global_search(request):
    """Unified RBAC-aware global search across students, groups, events, agenda and resources."""
    q = str(request.query_params.get("q", "")).strip()
    if len(q) < 2:
        return Response([])

    results = []
    user = request.user
    role = getattr(user, "role", None)

    # Students (RBAC-isolated)
    students_qs = Student.objects.select_related("group").filter(
        full_name__icontains=q
    ) | Student.objects.select_related("group").filter(registration_number__icontains=q)
    if user.is_staff or user.is_superuser:
        pass
    elif is_strict_professor(user):
        group_ids, _ = get_professor_scope(user)
        students_qs = students_qs.filter(group_id__in=group_ids)
    elif role == "STUDENT":
        students_qs = students_qs.filter(user=user)
    elif role == "GUARDIAN":
        students_qs = students_qs.filter(guardians__user=user).distinct()
    else:
        students_qs = students_qs.none()

    for student in students_qs[:5]:
        results.append(
            {
                "type": "STUDENT",
                "id": student.id,
                "title": student.full_name,
                "subtitle": f"Registration {student.registration_number}"
                + (f" · {student.group.short_name}" if student.group else ""),
                "href": f"/academic-record?studentId={student.id}",
            }
        )

    # Events
    for ev in Event.objects.filter(title__icontains=q)[:4]:
        results.append(
            {
                "type": "EVENT",
                "id": ev.id,
                "title": ev.title,
                "subtitle": f"Event · {ev.start_date.isoformat()}",
                "href": "/events",
            }
        )

    # Agenda items
    for ag in AgendaItem.objects.select_related("subject").filter(title__icontains=q)[:4]:
        results.append(
            {
                "type": "AGENDA",
                "id": ag.id,
                "title": ag.title,
                "subtitle": f"Agenda · {ag.date.isoformat()}",
                "href": "/agenda",
            }
        )

    # Resources (excluding guardians)
    if role != "GUARDIAN":
        for res in Resource.objects.filter(name__icontains=q)[:4]:
            results.append(
                {
                    "type": "RESOURCE",
                    "id": res.id,
                    "title": res.name,
                    "subtitle": f"Resource · {res.resource_type}",
                    "href": "/resources",
                }
            )

    return Response(results)


class ParentMeetingSlotViewSet(viewsets.ModelViewSet):
    queryset = (
        ParentMeetingSlot.objects.select_related("host", "booked_by", "student")
        .all()
        .order_by("date", "start_time")
    )
    serializer_class = ParentMeetingSlotSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve", "book", "cancel"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsProfessor]
        return super().get_permissions()

    def perform_create(self, serializer):
        serializer.save(host=self.request.user, status="AVAILABLE")

    def perform_update(self, serializer):
        user = self.request.user
        if not (user.is_staff or user.is_superuser):
            if serializer.instance.host_id != user.id:
                raise PermissionDenied("You can only modify your own meeting slots.")
        serializer.save()

    def perform_destroy(self, instance):
        user = self.request.user
        if not (user.is_staff or user.is_superuser):
            if instance.host_id != user.id:
                raise PermissionDenied("You can only delete your own meeting slots.")
        instance.delete()

    @action(detail=True, methods=["post"], url_path="book")
    def book(self, request, pk=None):
        user = request.user
        role = getattr(user, "role", None)
        if not (user.is_staff or user.is_superuser or role == "GUARDIAN"):
            raise PermissionDenied(
                "Only guardians or staff can book parent meeting slots."
            )
        slot = self.get_object()
        if slot.status != "AVAILABLE":
            return Response(
                {"error": "This meeting slot is no longer available."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        student = None
        if getattr(request.user, "role", None) == "GUARDIAN":
            guardian = getattr(request.user, "guardian_profile", None)
            student = guardian.student if guardian else None
        elif request.data.get("student_id"):
            student = Student.objects.filter(id=request.data.get("student_id")).first()

        slot.booked_by = request.user
        slot.student = student
        slot.topic = str(request.data.get("topic", "")).strip()
        slot.status = "BOOKED"
        slot.save(update_fields=["booked_by", "student", "topic", "status"])
        return Response(self.get_serializer(slot).data)

    @action(detail=True, methods=["post"], url_path="cancel")
    def cancel(self, request, pk=None):
        slot = self.get_object()
        is_allowed = (
            request.user.is_staff
            or request.user.is_superuser
            or slot.host_id == request.user.id
            or slot.booked_by_id == request.user.id
        )
        if not is_allowed:
            raise PermissionDenied("You cannot cancel this meeting reservation.")
        slot.booked_by = None
        slot.student = None
        slot.topic = ""
        slot.status = "AVAILABLE"
        slot.save(update_fields=["booked_by", "student", "topic", "status"])
        return Response(self.get_serializer(slot).data)


class SupportTicketViewSet(viewsets.ModelViewSet):
    queryset = (
        SupportTicket.objects.select_related("requester", "student")
        .prefetch_related("messages__sender")
        .all()
        .order_by("-updated_at")
    )
    serializer_class = SupportTicketSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ["protocol", "subject", "requester__name", "status", "category"]

    def get_permissions(self):
        if self.action in ["update_status", "destroy"]:
            self.permission_classes = [IsStaff]
        else:
            self.permission_classes = [IsAuthenticated]
        return super().get_permissions()

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.is_staff or user.is_superuser:
            return qs
        return qs.filter(requester=user)

    def perform_create(self, serializer):
        user = self.request.user
        student = serializer.validated_data.get("student")
        if student is None:
            if getattr(user, "role", None) == "STUDENT":
                student = getattr(user, "student_profile", None)
            elif getattr(user, "role", None) == "GUARDIAN":
                guardian = getattr(user, "guardian_profile", None)
                student = guardian.student if guardian else None
        ticket = serializer.save(requester=user, student=student)
        initial_body = str(self.request.data.get("message", "")).strip()
        if initial_body:
            SupportTicketMessage.objects.create(
                ticket=ticket, sender=user, body=initial_body
            )

    @action(detail=True, methods=["post"], url_path="reply")
    def reply(self, request, pk=None):
        ticket = self.get_object()
        body = str(request.data.get("body", "")).strip()
        if not body:
            return Response(
                {"error": "Message body is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        msg = SupportTicketMessage.objects.create(
            ticket=ticket, sender=request.user, body=body
        )
        if request.user.is_staff or request.user.is_superuser:
            if ticket.status == "OPEN":
                ticket.status = "IN_PROGRESS"
                ticket.save(update_fields=["status", "updated_at"])
        else:
            ticket.save(update_fields=["updated_at"])
        return Response(
            SupportTicketMessageSerializer(msg).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["post"], url_path="update-status")
    def update_status(self, request, pk=None):
        ticket = self.get_object()
        new_status = str(request.data.get("status", "")).upper()
        if new_status not in ("OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"):
            return Response(
                {"error": "Invalid ticket status."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        ticket.status = new_status
        ticket.save(update_fields=["status", "updated_at"])
        return Response(self.get_serializer(ticket).data)
