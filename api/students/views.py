import csv
import hashlib
import io
import uuid

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from school.models import Group
from school.scope import (
    assert_professor_scope,
    get_professor_scope,
    is_strict_professor,
)
from users.permissions import IsProfessor, IsStaff
from utils.pdfgen import pdfgen
from utils.qrcode_svg import generate_qr_svg_data_uri
from utils.spreadsheets import build_csv_response, build_xlsx_response
from utils.reports import (
    generate_efficiency_analysis,
    generate_financial_report,
    generate_student_academic_report,
    identify_students_needing_notification,
)
from utils.subject_utils import get_subject_names

from .models import (
    AbsenceJustification,
    Contract,
    Enrollment,
    EnrollmentDocument,
    Grade,
    Guardian,
    IssuedDeclaration,
    Presence,
    Student,
    Suspension,
    Tuition,
    Warning,
)
from .serializers import (
    AbsenceJustificationSerializer,
    ContractSerializer,
    EnrollmentDocumentSerializer,
    EnrollmentSerializer,
    GradeSerializer,
    GuardianSerializer,
    IssuedDeclarationSerializer,
    PresenceSerializer,
    StudentListSerializer,
    StudentSerializer,
    SuspensionSerializer,
    TuitionSerializer,
    WarningSerializer,
)


def _filter_student_related_queryset(queryset, user, allow_professor=True):
    if user.is_staff or user.is_superuser:
        return queryset
    role = getattr(user, "role", None)
    if allow_professor and role == "PROFESSOR":
        group_ids, _ = get_professor_scope(user)
        return queryset.filter(student__group_id__in=group_ids)
    if role == "STUDENT":
        return queryset.filter(student__user=user)
    if role == "GUARDIAN":
        return queryset.filter(student__guardians__user=user).distinct()
    return queryset.none()


class StudentViewSet(viewsets.ModelViewSet):
    queryset = (
        Student.objects.select_related("group", "group__itinerary", "user")
        .prefetch_related(
            "grade",
            "presence",
            "guardians",
            "warnings__issued_by",
            "suspensions__issued_by",
        )
        .all()
        .order_by("full_name")
    )
    serializer_class = StudentSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "full_name",
        "registration_number",
        "phone_number",
        "user__email",
        "cpf",
        "birthday",
        "address",
        "group__full_name",
        "group__short_name",
        "group__itinerary__full_name",
        "group__itinerary__short_name",
        "created_at",
    ]

    def get_permissions(self):
        if self.action in [
            "list",
            "retrieve",
            "download_grades_pdf",
            "download_presence_pdf",
            "academic_report",
            "download_academic_report",
            "student_card",
        ]:
            self.permission_classes = [IsAuthenticated]
        elif self.action in ["students_needing_attention", "efficiency_analysis"]:
            self.permission_classes = [IsProfessor]
        else:
            self.permission_classes = [IsStaff]
        return super().get_permissions()

    def _is_compact_list(self):
        return (
            self.action == "list"
            and str(self.request.query_params.get("compact", "")).lower()
            in ("1", "true", "yes")
        )

    def get_serializer_class(self):
        if self._is_compact_list():
            return StudentListSerializer
        return super().get_serializer_class()

    def get_queryset(self):
        if self._is_compact_list():
            queryset = Student.objects.select_related(
                "group", "group__itinerary", "user"
            ).order_by("full_name")
        else:
            queryset = super().get_queryset()
        user = self.request.user
        group_id = self.request.query_params.get("group")
        if group_id and str(group_id).isdigit():
            queryset = queryset.filter(group_id=int(group_id))
        if user.is_staff or user.is_superuser:
            return queryset
        if getattr(user, "role", None) == "PROFESSOR":
            group_ids, _ = get_professor_scope(user)
            return queryset.filter(group_id__in=group_ids)
        if getattr(user, "role", None) == "STUDENT":
            return queryset.filter(user=user)
        if getattr(user, "role", None) == "GUARDIAN":
            return queryset.filter(guardians__user=user).distinct()
        return queryset.none()

    @action(detail=True, methods=["get"], url_path="download-grades")
    def download_grades_pdf(self, request, pk=None):
        student = self.get_object()
        subjects = get_subject_names()
        current_year = timezone.now().year
        all_grades = Grade.objects.filter(
            student=student, year=current_year
        ).select_related("subject")

        grades_by_subject = {}
        for grade in all_grades:
            if not grade.subject or not grade.bimester:
                continue
            subject_name = grade.subject.full_name
            if subject_name not in grades_by_subject:
                grades_by_subject[subject_name] = [None, None, None, None]
            try:
                bimester_num = int(grade.bimester[0])
                if 1 <= bimester_num <= 4:
                    grades_by_subject[subject_name][bimester_num - 1] = grade.value
            except (ValueError, IndexError):
                continue

        data = {
            subject: grades_by_subject.get(subject, [None, None, None, None])
            for subject in subjects
        }
        return pdfgen(
            "grades.html",
            {"student": student, "data": data},
            f"Grades_{student.full_name}.pdf",
        )

    @action(detail=True, methods=["get"], url_path="download-presence")
    def download_presence_pdf(self, request, pk=None):
        student = self.get_object()
        current_year = timezone.now().year
        presence_records = Presence.objects.filter(
            student=student, date__year=current_year
        ).order_by("date")
        return pdfgen(
            "presence.html",
            {"student": student, "data": presence_records},
            f"Presence_{student.full_name}.pdf",
        )

    @action(detail=True, methods=["get"], url_path="student-card")
    def student_card(self, request, pk=None):
        """Return digital student ID card payload with scannable verification QR."""
        student = self.get_object()
        year = timezone.localdate().year
        declaration = (
            IssuedDeclaration.objects.filter(
                student=student, declaration_type="ENROLLMENT"
            )
            .order_by("-issued_at")
            .first()
        )
        if not declaration:
            raw = f"card:{student.id}:{year}:{student.registration_number}"
            vhash = hashlib.sha256(raw.encode("utf-8")).hexdigest()[:32]
            declaration, _ = IssuedDeclaration.objects.get_or_create(
                verification_hash=vhash,
                defaults={
                    "student": student,
                    "declaration_type": "ENROLLMENT",
                    "issued_by": request.user,
                    "metadata": {
                        "year": year,
                        "group": student.group.full_name if student.group else "Sem turma",
                    },
                },
            )
        frontend_url = getattr(settings, "FRONTEND_URL", "http://localhost:3000").rstrip("/")
        verify_url = f"{frontend_url}/verify/{declaration.verification_hash}"
        return Response(
            {
                "student_id": student.id,
                "full_name": student.full_name,
                "registration_number": student.registration_number,
                "group": student.group.full_name if student.group else None,
                "academic_year": year,
                "valid_until": f"31/12/{year}",
                "verification_hash": declaration.verification_hash,
                "verify_url": verify_url,
                "qr_data_uri": generate_qr_svg_data_uri(verify_url),
            }
        )

    @action(detail=True, methods=["get"], url_path="academic-report")
    def academic_report(self, request, pk=None):
        """Generate comprehensive academic report for student"""
        student = self.get_object()
        report = generate_student_academic_report(student)
        return Response(report)

    @action(detail=True, methods=["get"], url_path="download-academic-report")
    def download_academic_report(self, request, pk=None):
        """Download comprehensive academic report PDF"""
        current_year = timezone.now().year
        student = self.get_object()
        report = generate_student_academic_report(student, year=current_year)

        context = {
            "student": student,
            "grades": report["grades"],
            "attendance": report["attendance"],
            "discipline": report["discipline"],
            "now": timezone.now(),
        }

        return pdfgen(
            "academic_report.html",
            context,
            f"Relatorio_Academico_{student.full_name}.pdf",
        )

    @action(detail=False, methods=["get"], url_path="students-needing-attention")
    def students_needing_attention(self, request):
        """Identify students needing notifications"""
        group_ids = None
        if is_strict_professor(request.user):
            group_ids, _ = get_professor_scope(request.user)
        notifications = identify_students_needing_notification(group_ids=group_ids)
        return Response(notifications)

    @action(detail=False, methods=["get"], url_path="efficiency-analysis")
    def efficiency_analysis(self, request):
        """Generate efficiency analysis (approval and dropout rates) for all students"""
        year = request.query_params.get("year", None)
        if year is not None:
            try:
                year = int(year)
            except (ValueError, TypeError):
                return Response(
                    {"error": "Invalid year parameter"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        group_ids = None
        if is_strict_professor(request.user):
            group_ids, _ = get_professor_scope(request.user)
        analysis = generate_efficiency_analysis(None, year, group_ids=group_ids)
        return Response(analysis)

    @action(detail=False, methods=["post"], url_path="import-csv")
    def import_csv(self, request):
        """Bulk-import students from an uploaded CSV file."""
        upload = request.FILES.get("file")
        if not upload:
            return Response(
                {"error": "CSV file is required under field 'file'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            decoded = upload.read().decode("utf-8-sig")
        except UnicodeDecodeError:
            return Response(
                {"error": "File must be UTF-8 encoded CSV."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reader = csv.DictReader(io.StringIO(decoded))
        User = get_user_model()
        created = 0
        errors = []
        for idx, row in enumerate(reader, start=2):
            email = (row.get("email") or "").strip().lower()
            full_name = (row.get("full_name") or row.get("name") or "").strip()
            reg_num = (row.get("registration_number") or "").strip()
            cpf = "".join(ch for ch in (row.get("cpf") or "") if ch.isdigit())
            phone = (row.get("phone_number") or "(11) 90000-0000").strip()
            birthday = (row.get("birthday") or "2010-01-01").strip()
            address = "".join(ch for ch in (row.get("address") or "01310100") if ch.isdigit())
            group_id = (row.get("group_id") or "").strip()
            password = (row.get("password") or "dev123").strip()

            if not email or not full_name or not reg_num or not cpf:
                errors.append(
                    {"row": idx, "error": "Missing required fields (email, full_name, registration_number, cpf)."}
                )
                continue
            if User.objects.filter(email__iexact=email).exists():
                errors.append({"row": idx, "error": f"Email {email} already exists."})
                continue
            if Student.objects.filter(registration_number=reg_num).exists():
                errors.append({"row": idx, "error": f"Registration {reg_num} already exists."})
                continue

            group = Group.objects.filter(id=int(group_id)).first() if group_id.isdigit() else None
            try:
                user = User.objects.create_user(
                    email=email,
                    password=password,
                    name=full_name,
                    role=User.Role.STUDENT,
                )
                student = Student(
                    user=user,
                    full_name=full_name,
                    registration_number=reg_num,
                    phone_number=phone,
                    cpf=cpf,
                    birthday=birthday,
                    address=address,
                    group=group,
                )
                student.full_clean()
                student.save()
                created += 1
            except Exception as exc:
                User.objects.filter(email__iexact=email).delete()
                errors.append({"row": idx, "error": str(exc)})

        return Response(
            {"created": created, "errors": errors},
            status=status.HTTP_201_CREATED if created > 0 else status.HTTP_200_OK,
        )

    @action(detail=False, methods=["get"], url_path="export")
    def export_data(self, request):
        """Export students, grades, presences, or tuitions as CSV or Excel (.xlsx)."""
        dataset = str(request.query_params.get("dataset", "students")).lower()
        export_format = str(request.query_params.get("export_format", "csv")).lower()
        year_param = request.query_params.get("year")
        year = int(year_param) if year_param and year_param.isdigit() else None

        if dataset == "grades":
            qs = Grade.objects.select_related("student", "subject").order_by(
                "student__full_name", "subject__full_name", "bimester"
            )
            if year:
                qs = qs.filter(year=year)
            headers = ["Matrícula", "Estudante", "Disciplina", "Ano", "Bimestre", "Nota"]
            rows = [
                [
                    g.student.registration_number if g.student else "",
                    g.student.full_name if g.student else "",
                    g.subject.full_name if g.subject else "",
                    g.year,
                    g.bimester,
                    g.value,
                ]
                for g in qs
            ]
            sheet_name = "Boletins"
        elif dataset == "presences":
            qs = Presence.objects.select_related("student").order_by("-date", "student__full_name")
            if year:
                qs = qs.filter(date__year=year)
            headers = ["Matrícula", "Estudante", "Data", "Presença"]
            rows = [
                [
                    p.student.registration_number if p.student else "",
                    p.student.full_name if p.student else "",
                    p.date.isoformat(),
                    "Presente" if p.presence else "Falta",
                ]
                for p in qs
            ]
            sheet_name = "Frequencia"
        elif dataset == "tuitions":
            qs = Tuition.objects.select_related("student").order_by("-due_date")
            if year:
                qs = qs.filter(reference_month__year=year)
            headers = [
                "Matrícula",
                "Estudante",
                "Referência",
                "Vencimento",
                "Pagamento",
                "Valor",
                "Status",
                "Método",
            ]
            rows = [
                [
                    t.student.registration_number,
                    t.student.full_name,
                    t.reference_month.isoformat(),
                    t.due_date.isoformat(),
                    t.payment_date.isoformat() if t.payment_date else "",
                    float(t.amount),
                    t.status,
                    t.payment_method,
                ]
                for t in qs
            ]
            sheet_name = "Financeiro"
        else:
            qs = Student.objects.select_related("group", "user").order_by("full_name")
            headers = ["Matrícula", "Nome", "E-mail", "CPF", "Telefone", "Turma"]
            rows = [
                [
                    s.registration_number,
                    s.full_name,
                    s.user.email,
                    s.cpf,
                    s.phone_number,
                    s.group.full_name if s.group else "",
                ]
                for s in qs
            ]
            sheet_name = "Estudantes"

        filename = f"school-secretary-{dataset}"
        if export_format == "xlsx":
            return build_xlsx_response(filename, sheet_name, headers, rows)
        return build_csv_response(filename, headers, rows)


class GradeViewSet(viewsets.ModelViewSet):
    queryset = (
        Grade.objects.select_related("student", "subject")
        .all()
        .order_by("student__full_name", "subject__full_name", "year", "bimester")
    )
    serializer_class = GradeSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "student__full_name",
        "student__registration_number",
        "subject__full_name",
        "subject__short_name",
        "year",
        "bimester",
        "value",
        "created_at",
    ]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsProfessor]
        return super().get_permissions()

    def get_queryset(self):
        qs = _filter_student_related_queryset(
            super().get_queryset(), self.request.user, allow_professor=True
        )
        if is_strict_professor(self.request.user):
            _, subject_ids = get_professor_scope(self.request.user)
            qs = qs.filter(subject_id__in=subject_ids)
        year = self.request.query_params.get("year")
        if year and year.isdigit():
            qs = qs.filter(year=int(year))
        student_id = self.request.query_params.get("student")
        if student_id and student_id.isdigit():
            qs = qs.filter(student_id=int(student_id))
        group_id = self.request.query_params.get("group")
        if group_id and group_id.isdigit():
            qs = qs.filter(student__group_id=int(group_id))
        subject_id = self.request.query_params.get("subject")
        if subject_id and subject_id.isdigit():
            qs = qs.filter(subject_id=int(subject_id))
        bimester = self.request.query_params.get("bimester")
        if bimester:
            qs = qs.filter(bimester=bimester)
        return qs

    def perform_create(self, serializer):
        student = serializer.validated_data.get("student")
        subject = serializer.validated_data.get("subject")
        assert_professor_scope(
            self.request.user,
            group_id=student.group_id if student else None,
            subject_id=subject.id if subject else None,
        )
        serializer.save()

    def perform_update(self, serializer):
        student = serializer.validated_data.get("student", serializer.instance.student)
        subject = serializer.validated_data.get("subject", serializer.instance.subject)
        assert_professor_scope(
            self.request.user,
            group_id=student.group_id if student else None,
            subject_id=subject.id if subject else None,
        )
        serializer.save()


class GuardianViewSet(viewsets.ModelViewSet):
    queryset = (
        Guardian.objects.select_related("student", "user").all().order_by("full_name")
    )
    serializer_class = GuardianSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "full_name",
        "student__full_name",
        "student__registration_number",
        "phone_number",
        "cpf",
        "user__email",
        "birthday",
        "address",
        "created_at",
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
        if getattr(user, "role", None) == "GUARDIAN":
            return queryset.filter(user=user)
        if getattr(user, "role", None) == "STUDENT":
            return queryset.filter(student__user=user)
        return queryset.none()


class ContractViewSet(viewsets.ModelViewSet):
    queryset = (
        Contract.objects.select_related("guardian", "student")
        .all()
        .order_by("-created_at")
    )
    serializer_class = ContractSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "guardian__full_name",
        "guardian__cpf",
        "student__full_name",
        "student__registration_number",
        "created_at",
    ]

    def get_permissions(self):
        if self.action in ["list", "retrieve", "download_contract_pdf"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsStaff]
        return super().get_permissions()

    def get_queryset(self):
        return _filter_student_related_queryset(
            super().get_queryset(), self.request.user, allow_professor=False
        )

    @action(detail=True, methods=["get"], url_path="download-contract")
    def download_contract_pdf(self, request, pk=None):
        contract = self.get_object()
        guardian_name = (
            contract.guardian.full_name if contract.guardian else "Responsavel"
        )
        student_name = contract.student.full_name if contract.student else "Estudante"
        return pdfgen(
            "contract.html",
            {"data": contract},
            f"Contract_{contract.id}_{guardian_name}-{student_name}.pdf",
        )


class PresenceViewSet(viewsets.ModelViewSet):
    queryset = (
        Presence.objects.select_related("student")
        .all()
        .order_by("student__full_name", "date")
    )
    serializer_class = PresenceSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "student__full_name",
        "student__registration_number",
        "date",
        "presence",
        "created_at",
    ]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsProfessor]
        return super().get_permissions()

    def get_queryset(self):
        qs = _filter_student_related_queryset(
            super().get_queryset(), self.request.user, allow_professor=True
        )
        student_id = self.request.query_params.get("student")
        if student_id and student_id.isdigit():
            qs = qs.filter(student_id=int(student_id))
        group_id = self.request.query_params.get("group")
        if group_id and group_id.isdigit():
            qs = qs.filter(student__group_id=int(group_id))
        date_param = self.request.query_params.get("date")
        if date_param:
            qs = qs.filter(date=date_param)
        return qs

    def perform_create(self, serializer):
        student = serializer.validated_data.get("student")
        assert_professor_scope(
            self.request.user,
            group_id=student.group_id if student else None,
        )
        serializer.save()

    def perform_update(self, serializer):
        student = serializer.validated_data.get("student", serializer.instance.student)
        assert_professor_scope(
            self.request.user,
            group_id=student.group_id if student else None,
        )
        serializer.save()

    @action(detail=False, methods=["get"], url_path="absence-report")
    def absence_report(self, request):
        """Generate absence report and identify students with >25% absences"""
        students_qs = Student.objects.all()
        if is_strict_professor(request.user):
            group_ids, _ = get_professor_scope(request.user)
            students_qs = students_qs.filter(group_id__in=group_ids)

        students_stats = (
            students_qs.annotate(
                total_days=Count("presence"),
                absences=Count("presence", filter=Q(presence__presence=False)),
            )
            .filter(total_days__gt=0)
            .order_by("full_name")
        )

        students_with_absences = []
        for student in students_stats:
            absence_rate = (student.absences / student.total_days) * 100
            students_with_absences.append(
                {
                    "student_id": student.id,
                    "student_name": student.full_name,
                    "total_days": student.total_days,
                    "absences": student.absences,
                    "absence_rate": round(absence_rate, 2),
                    "needs_notification": absence_rate > 25,
                }
            )

        return Response(students_with_absences)


class WarningViewSet(viewsets.ModelViewSet):
    queryset = (
        Warning.objects.select_related("student", "issued_by")
        .all()
        .order_by("-date")
    )
    serializer_class = WarningSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "student__full_name",
        "student__registration_number",
        "reason",
        "date",
    ]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsStaff]
        return super().get_permissions()

    def get_queryset(self):
        qs = _filter_student_related_queryset(
            super().get_queryset(), self.request.user, allow_professor=True
        )
        student_id = self.request.query_params.get("student")
        if student_id and student_id.isdigit():
            qs = qs.filter(student_id=int(student_id))
        return qs

    def perform_create(self, serializer):
        if serializer.validated_data.get("issued_by") is None:
            serializer.save(issued_by=self.request.user)
        else:
            serializer.save()


class SuspensionViewSet(viewsets.ModelViewSet):
    queryset = (
        Suspension.objects.select_related("student", "issued_by")
        .all()
        .order_by("-start_date")
    )
    serializer_class = SuspensionSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "student__full_name",
        "student__registration_number",
        "reason",
        "start_date",
        "end_date",
    ]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsStaff]
        return super().get_permissions()

    def get_queryset(self):
        qs = _filter_student_related_queryset(
            super().get_queryset(), self.request.user, allow_professor=True
        )
        student_id = self.request.query_params.get("student")
        if student_id and student_id.isdigit():
            qs = qs.filter(student_id=int(student_id))
        return qs

    def perform_create(self, serializer):
        if serializer.validated_data.get("issued_by") is None:
            serializer.save(issued_by=self.request.user)
        else:
            serializer.save()


class TuitionViewSet(viewsets.ModelViewSet):
    queryset = (
        Tuition.objects.select_related("student").all().order_by("-due_date")
    )
    serializer_class = TuitionSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "student__full_name",
        "student__registration_number",
        "status",
        "due_date",
        "reference_month",
    ]

    def get_permissions(self):
        if self.action in [
            "list",
            "retrieve",
            "payment_history",
            "financial_report",
            "download_financial_report",
            "checkout",
            "pay",
            "download_receipt",
        ]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsStaff]
        return super().get_permissions()

    def get_queryset(self):
        return _filter_student_related_queryset(
            super().get_queryset(), self.request.user, allow_professor=False
        )

    def _resolve_target_student(self, request):
        student_id = request.query_params.get("student_id")
        user = request.user
        allowed_students = Student.objects.all()
        if not (user.is_staff or user.is_superuser):
            role = getattr(user, "role", None)
            if role == "STUDENT":
                allowed_students = allowed_students.filter(user=user)
            elif role == "GUARDIAN":
                allowed_students = allowed_students.filter(guardians__user=user)
            else:
                allowed_students = allowed_students.none()

        if student_id:
            try:
                student_id_int = int(student_id)
            except (ValueError, TypeError):
                return None, Response(
                    {"error": "Invalid student_id parameter"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            student = get_object_or_404(allowed_students, id=student_id_int)
            return student, None

        if not (user.is_staff or user.is_superuser):
            student = allowed_students.first()
            if not student:
                return None, Response(
                    {"error": "Student not found for current user"},
                    status=status.HTTP_404_NOT_FOUND,
                )
            return student, None

        return None, None

    @action(detail=False, methods=["get"], url_path="payment-history")
    def payment_history(self, request):
        """Get payment history for accessible students"""
        student, error_response = self._resolve_target_student(request)
        if error_response:
            return error_response

        tuitions = self.get_queryset().order_by("-reference_month")
        if student:
            tuitions = tuitions.filter(student=student)

        serializer = self.get_serializer(tuitions, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=["get"], url_path="financial-report")
    def financial_report(self, request):
        """Generate financial report"""
        student, error_response = self._resolve_target_student(request)
        if error_response:
            return error_response
        report = generate_financial_report(student)
        return Response(report)

    @action(detail=False, methods=["get"], url_path="download-financial-report")
    def download_financial_report(self, request):
        """Download financial report PDF"""
        current_year = timezone.now().year
        student, error_response = self._resolve_target_student(request)
        if error_response:
            return error_response
        report = generate_financial_report(student, year=current_year)

        context = {
            "student": student,
            "summary": report["summary"],
            "payment_history": report["payment_history"],
            "now": timezone.now(),
        }

        filename = (
            f"Relatorio_Financeiro_{student.full_name}.pdf"
            if student
            else "Relatorio_Financeiro_Geral.pdf"
        )

        return pdfgen(
            "financial_report.html",
            context,
            filename,
        )

    @action(detail=True, methods=["post"], url_path="checkout")
    def checkout(self, request, pk=None):
        """Generate simulated Pix QR or Boleto digitable line for tuition settlement."""
        tuition = self.get_object()
        if tuition.status == "PAID":
            return Response(
                {"error": "Tuition is already paid."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        method = str(request.data.get("payment_method", "PIX")).upper()
        if method not in ("PIX", "BOLETO"):
            return Response(
                {"error": "Supported checkout methods are PIX and BOLETO."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        tx_code = f"{method}-{tuition.id:05d}-{uuid.uuid4().hex[:8].upper()}"
        if method == "PIX":
            pix_payload = (
                f"00020126360014BR.GOV.BCB.PIX011400000000000100"
                f"5204000053039865406{tuition.amount:.2f}5802BR5915COLEGIOEXEMPLO"
                f"62070503{tx_code[:8]}"
            )
            return Response(
                {
                    "payment_method": "PIX",
                    "transaction_code": tx_code,
                    "pix_code": pix_payload,
                    "qr_data_uri": generate_qr_svg_data_uri(pix_payload[:120]),
                    "amount": float(tuition.amount),
                }
            )

        digitable_line = (
            f"34191.79001 01043.510047 91020.150008 1 "
            f"{tuition.due_date.strftime('%Y%m%d')}{int(tuition.amount * 100):010d}"
        )
        return Response(
            {
                "payment_method": "BOLETO",
                "transaction_code": tx_code,
                "digitable_line": digitable_line,
                "amount": float(tuition.amount),
            }
        )

    @action(detail=True, methods=["post"], url_path="pay")
    def pay(self, request, pk=None):
        """Confirm simulated payment settlement and generate receipt code."""
        tuition = self.get_object()
        if tuition.status == "PAID":
            return Response(self.get_serializer(tuition).data)

        method = str(request.data.get("payment_method", "PIX")).upper()
        is_admin = request.user.is_staff or request.user.is_superuser
        allowed_methods = ("PIX", "BOLETO", "CARD", "CASH") if is_admin else ("PIX", "BOLETO")
        if method not in allowed_methods:
            if not is_admin and method == "CASH":
                raise PermissionDenied("Only staff can register cash payments.")
            method = "PIX"
        tx_code = str(request.data.get("transaction_code", "")).strip()
        if not tx_code:
            tx_code = f"{method}-{tuition.id:05d}-{uuid.uuid4().hex[:8].upper()}"

        today = timezone.localdate()
        tuition.status = "PAID"
        tuition.payment_date = today
        tuition.payment_method = method
        tuition.transaction_code = tx_code
        tuition.receipt_code = f"REC-{today.year}-{tuition.id:05d}"
        tuition.save()
        return Response(self.get_serializer(tuition).data)

    @action(detail=True, methods=["get"], url_path="download-receipt")
    def download_receipt(self, request, pk=None):
        """Download official PDF payment receipt for a paid tuition."""
        tuition = self.get_object()
        if tuition.status != "PAID":
            return Response(
                {"error": "Receipt is only available for paid tuitions."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        context = {
            "tuition": tuition,
            "student": tuition.student,
            "now": timezone.now(),
        }
        return pdfgen(
            "payment_receipt.html",
            context,
            f"Recibo_{tuition.receipt_code or tuition.id}.pdf",
        )


class EnrollmentViewSet(viewsets.ModelViewSet):
    queryset = (
        Enrollment.objects.select_related("student", "group")
        .prefetch_related("documents")
        .all()
        .order_by("-year", "-enrollment_date")
    )
    serializer_class = EnrollmentSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = [
        "student__full_name",
        "student__registration_number",
        "group__full_name",
        "year",
        "status",
    ]

    def get_permissions(self):
        if self.action in ["list", "retrieve", "create"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsStaff]
        return super().get_permissions()

    def get_queryset(self):
        return _filter_student_related_queryset(
            super().get_queryset(), self.request.user, allow_professor=True
        )

    def perform_create(self, serializer):
        user = self.request.user
        if user.is_staff or user.is_superuser:
            serializer.save()
            return
        if getattr(user, "role", None) == "GUARDIAN":
            guardian = getattr(user, "guardian_profile", None)
            student = serializer.validated_data.get("student")
            if not guardian or not student or guardian.student_id != student.id:
                raise PermissionDenied(
                    "Guardians can only submit enrollments for their linked student."
                )
            serializer.save(status="PENDING")
            return
        raise PermissionDenied("Only staff or guardians can create enrollments.")

    @action(detail=True, methods=["post"], url_path="approve")
    def approve(self, request, pk=None):
        enrollment = self.get_object()
        enrollment.status = "APPROVED"
        enrollment.save(update_fields=["status"])
        if enrollment.student and enrollment.group:
            enrollment.student.group = enrollment.group
            enrollment.student.save(update_fields=["group"])
        return Response(self.get_serializer(enrollment).data)

    @action(detail=True, methods=["post"], url_path="reject")
    def reject(self, request, pk=None):
        enrollment = self.get_object()
        enrollment.status = "REJECTED"
        enrollment.save(update_fields=["status"])
        return Response(self.get_serializer(enrollment).data)


class EnrollmentDocumentViewSet(viewsets.ModelViewSet):
    queryset = EnrollmentDocument.objects.select_related(
        "enrollment", "enrollment__student"
    ).all()
    serializer_class = EnrollmentDocumentSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve", "create"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsStaff]
        return super().get_permissions()

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.is_staff or user.is_superuser:
            return qs
        role = getattr(user, "role", None)
        if role == "GUARDIAN":
            return qs.filter(enrollment__student__guardians__user=user).distinct()
        if role == "STUDENT":
            return qs.filter(enrollment__student__user=user)
        return qs.none()

    def perform_create(self, serializer):
        user = self.request.user
        enrollment = serializer.validated_data["enrollment"]
        if user.is_staff or user.is_superuser:
            serializer.save()
            return
        if getattr(user, "role", None) == "GUARDIAN":
            guardian = getattr(user, "guardian_profile", None)
            if guardian and guardian.student_id == enrollment.student_id:
                serializer.save()
                return
        raise PermissionDenied("Not authorized to upload documents for this enrollment.")


class AbsenceJustificationViewSet(viewsets.ModelViewSet):
    queryset = (
        AbsenceJustification.objects.select_related("student", "reviewed_by")
        .all()
        .order_by("-created_at")
    )
    serializer_class = AbsenceJustificationSerializer

    def get_permissions(self):
        if self.action in ["approve", "reject", "destroy"]:
            self.permission_classes = [IsStaff]
        else:
            self.permission_classes = [IsAuthenticated]
        return super().get_permissions()

    def get_queryset(self):
        qs = _filter_student_related_queryset(
            super().get_queryset(), self.request.user, allow_professor=True
        )
        student_id = self.request.query_params.get("student")
        if student_id and student_id.isdigit():
            qs = qs.filter(student_id=int(student_id))
        return qs

    def perform_create(self, serializer):
        user = self.request.user
        student = serializer.validated_data["student"]
        if user.is_staff or user.is_superuser:
            serializer.save()
            return
        role = getattr(user, "role", None)
        if role == "STUDENT" and student.user_id == user.id:
            serializer.save()
            return
        if role == "GUARDIAN":
            guardian = getattr(user, "guardian_profile", None)
            if guardian and guardian.student_id == student.id:
                serializer.save()
                return
        raise PermissionDenied("You can only submit justifications for your own student.")

    def perform_update(self, serializer):
        user = self.request.user
        if user.is_staff or user.is_superuser:
            serializer.save()
            return
        if serializer.instance.status != "PENDING":
            raise PermissionDenied(
                "Only pending absence justifications can be edited."
            )
        serializer.save(student=serializer.instance.student)

    @action(detail=True, methods=["post"], url_path="approve")
    def approve(self, request, pk=None):
        justification = self.get_object()
        justification.status = "APPROVED"
        justification.reviewed_by = request.user
        justification.review_notes = str(request.data.get("review_notes", "")).strip()
        justification.save(update_fields=["status", "reviewed_by", "review_notes"])

        # Excuse the absence for that student & date safely without risking MultipleObjectsReturned
        existing_presence = Presence.objects.filter(
            student=justification.student,
            date=justification.date,
        ).first()
        if existing_presence:
            existing_presence.presence = True
            existing_presence.save(update_fields=["presence"])
        else:
            Presence.objects.create(
                student=justification.student,
                date=justification.date,
                presence=True,
            )
        return Response(self.get_serializer(justification).data)

    @action(detail=True, methods=["post"], url_path="reject")
    def reject(self, request, pk=None):
        justification = self.get_object()
        justification.status = "REJECTED"
        justification.reviewed_by = request.user
        justification.review_notes = str(request.data.get("review_notes", "")).strip()
        justification.save(update_fields=["status", "reviewed_by", "review_notes"])
        return Response(self.get_serializer(justification).data)


class IssuedDeclarationViewSet(viewsets.ModelViewSet):
    queryset = (
        IssuedDeclaration.objects.select_related("student", "student__group", "issued_by")
        .all()
        .order_by("-issued_at")
    )
    serializer_class = IssuedDeclarationSerializer

    def get_permissions(self):
        if self.action == "verify":
            self.permission_classes = [AllowAny]
        elif self.action in ["list", "retrieve", "create", "download"]:
            self.permission_classes = [IsAuthenticated]
        else:
            self.permission_classes = [IsStaff]
        return super().get_permissions()

    def get_queryset(self):
        if self.action == "verify":
            return super().get_queryset()
        qs = _filter_student_related_queryset(
            super().get_queryset(), self.request.user, allow_professor=True
        )
        student_id = self.request.query_params.get("student")
        if student_id and student_id.isdigit():
            qs = qs.filter(student_id=int(student_id))
        return qs

    def perform_create(self, serializer):
        user = self.request.user
        student = serializer.validated_data["student"]
        role = getattr(user, "role", None)
        allowed = user.is_staff or user.is_superuser
        if role == "STUDENT" and student.user_id == user.id:
            allowed = True
        elif role == "GUARDIAN":
            guardian = getattr(user, "guardian_profile", None)
            if guardian and guardian.student_id == student.id:
                allowed = True
        if not allowed:
            raise PermissionDenied("Not authorized to issue declarations for this student.")

        decl_type = serializer.validated_data["declaration_type"]
        year = timezone.localdate().year
        raw = f"{student.id}:{decl_type}:{timezone.now().isoformat()}:{uuid.uuid4().hex}"
        verification_hash = hashlib.sha256(raw.encode("utf-8")).hexdigest()[:32]

        total_days = Presence.objects.filter(student=student, date__year=year).count()
        presences = Presence.objects.filter(
            student=student, date__year=year, presence=True
        ).count()
        attendance_pct = round((presences / total_days) * 100, 1) if total_days > 0 else 100.0
        unpaid_count = Tuition.objects.filter(
            student=student, reference_month__year=year
        ).exclude(status="PAID").count()

        metadata = {
            "year": year,
            "group": student.group.full_name if student.group else "Sem turma",
            "attendance_rate": attendance_pct,
            "total_days": total_days,
            "financial_clear": unpaid_count == 0,
        }
        serializer.save(
            verification_hash=verification_hash,
            issued_by=user,
            metadata=metadata,
        )

    @action(detail=True, methods=["get"], url_path="download")
    def download(self, request, pk=None):
        declaration = self.get_object()
        student = declaration.student
        meta = declaration.metadata or {}
        year = meta.get("year", timezone.localdate().year)
        group_name = meta.get("group") or (student.group.full_name if student.group else "Turma Regular")

        if declaration.declaration_type == "ATTENDANCE":
            title = "Declaração de Frequência Escolar"
            body_text = (
                f"Declaramos para os devidos fins que o(a) estudante {student.full_name}, "
                f"matrícula nº {student.registration_number}, regularmente matriculado(a) na turma {group_name}, "
                f"apresenta frequência escolar de {meta.get('attendance_rate', 100)}% no ano letivo de {year}."
            )
        elif declaration.declaration_type == "ANNUAL_CLEARANCE":
            title = "Declaração de Quitação Anual de Débitos"
            status_text = (
                "encontra-se em situação de plena quitação financeira"
                if meta.get("financial_clear", True)
                else "possui parcelas pendentes em acompanhamento pela secretaria"
            )
            body_text = (
                f"Declaramos para os fins da Lei nº 12.007/2009 que o(a) estudante {student.full_name}, "
                f"matrícula nº {student.registration_number}, {status_text} referente ao ano letivo de {year}."
            )
        else:
            title = "Declaração de Matrícula"
            body_text = (
                f"Declaramos para os devidos fins que {student.full_name}, matrícula nº {student.registration_number}, "
                f"encontra-se regularmente matriculado(a) nesta instituição de ensino na turma {group_name} "
                f"no ano letivo de {year}."
            )

        frontend_url = getattr(settings, "FRONTEND_URL", "http://localhost:3000").rstrip("/")
        verify_url = f"{frontend_url}/verify/{declaration.verification_hash}"
        qr_data_uri = generate_qr_svg_data_uri(verify_url)

        return pdfgen(
            "official_declaration.html",
            {
                "declaration": declaration,
                "student": student,
                "title": title,
                "body_text": body_text,
                "issued_at": declaration.issued_at,
                "verify_url": verify_url,
                "qr_data_uri": qr_data_uri,
            },
            f"Declaracao_{declaration.declaration_type}_{declaration.verification_hash[:8]}.pdf",
        )

    @action(
        detail=False,
        methods=["get"],
        url_path=r"verify/(?P<verification_hash>[a-fA-F0-9]+)",
        permission_classes=[AllowAny],
    )
    def verify(self, request, verification_hash=None):
        declaration = (
            IssuedDeclaration.objects.select_related("student", "student__group")
            .filter(verification_hash=verification_hash)
            .first()
        )
        if not declaration:
            return Response(
                {"valid": False, "error": "Document not found or invalid verification hash."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(
            {
                "valid": True,
                "declaration_type": declaration.declaration_type,
                "student_name": declaration.student.full_name,
                "registration_number": declaration.student.registration_number,
                "group": declaration.student.group.full_name if declaration.student.group else None,
                "issued_at": declaration.issued_at.isoformat(),
                "verification_hash": declaration.verification_hash,
                "metadata": declaration.metadata,
            }
        )
