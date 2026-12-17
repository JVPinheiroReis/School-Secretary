from datetime import date, time, timedelta

from django.conf import settings
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.utils import timezone

from resources.models import Resource
from school.models import (
    AgendaItem,
    Event,
    Group,
    Itinerary,
    Lesson,
    Notification,
    Professor,
    Room,
    Subject,
    WeeklyLessonPlan,
)
from students.models import Contract, Grade, Guardian, Presence, Student, Warning
from users.models import User

DEMO_PASSWORD = "dev123"


class Command(BaseCommand):
    help = "Seed realistic local development school data into the database (idempotent)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--force",
            action="store_true",
            help="Allow seeding development data even when DEBUG is False.",
        )

    def handle(self, *args, **options):
        if not settings.DEBUG and not options["force"]:
            self.stdout.write(
                self.style.WARNING(
                    "Skipping development data seeding because DEBUG is False."
                )
            )
            return

        call_command("ensure_dev_root", force=options["force"], stdout=self.stdout)

        itineraries = self._seed_itineraries()
        groups = self._seed_groups(itineraries)
        subjects = self._seed_subjects()
        users = self._seed_users()
        professor = self._seed_professor(users["professor"], subjects[0])
        student = self._seed_student(users["student"], groups[0])
        student2 = self._seed_extra_student(
            users["student2"],
            groups[0],
            registration_number="202602",
            phone_number="(11) 97654-3211",
            cpf="64382979099",
            birthday=date(2010, 4, 15),
        )
        student3 = self._seed_extra_student(
            users["student3"],
            groups[0],
            registration_number="202603",
            phone_number="(11) 97654-3212",
            cpf="68588002043",
            birthday=date(2010, 11, 3),
        )
        guardian = self._seed_guardian(users["guardian"], student)
        Contract.objects.get_or_create(guardian=guardian, student=student)

        lessons = self._seed_lessons(groups, professor, subjects)
        self._seed_grades_and_presence(student, subjects)
        self._seed_extra_student_academics(student2, student3, subjects, users["staff"])
        self._seed_events_and_agenda(subjects)
        self._seed_rooms_and_resources()
        self._seed_notifications(users)
        self._seed_weekly_plans(professor, lessons)

        self.stdout.write(
            self.style.SUCCESS(
                "Development school data seeded successfully "
                "(demo accounts password: 'dev123')."
            )
        )

    def _seed_itineraries(self):
        items = [
            ("EF-II", "Ensino Fundamental II"),
            ("CNT", "Ciências da Natureza e Tecnologias"),
            ("CHSA", "Ciências Humanas e Sociais Aplicadas"),
        ]
        result = []
        for short_name, full_name in items:
            obj, _ = Itinerary.objects.get_or_create(
                short_name=short_name,
                defaults={"full_name": full_name},
            )
            result.append(obj)
        return result

    def _seed_groups(self, itineraries):
        items = [
            ("9ºA", "9º Ano A — Ensino Fundamental", itineraries[0]),
            ("1ºEM", "1º Ano A — Ensino Médio", itineraries[1]),
            ("2ºEM", "2º Ano A — Ensino Médio", itineraries[2]),
        ]
        result = []
        for short_name, full_name, itinerary in items:
            obj, _ = Group.objects.get_or_create(
                short_name=short_name,
                defaults={"full_name": full_name, "itinerary": itinerary},
            )
            result.append(obj)
        return result

    def _seed_subjects(self):
        items = [
            ("MAT", "Matemática"),
            ("PORT", "Língua Portuguesa"),
            ("FIS", "Física"),
            ("HIST", "História"),
            ("BIO", "Biologia"),
            ("ING", "Língua Inglesa"),
        ]
        result = []
        for short_name, full_name in items:
            obj, _ = Subject.objects.get_or_create(
                short_name=short_name,
                defaults={"full_name": full_name},
            )
            result.append(obj)
        return result

    def _seed_users(self):
        specs = {
            "staff": (
                "secretaria@colegioexemplo.edu.br",
                "Ana Paula Secretaria",
                User.Role.STAFF,
            ),
            "professor": (
                "professor@colegioexemplo.edu.br",
                "Prof. Carlos Eduardo Almeida",
                User.Role.PROFESSOR,
            ),
            "student": (
                "aluno@colegioexemplo.edu.br",
                "Mariana Costa Ferreira",
                User.Role.STUDENT,
            ),
            "student2": (
                "lucas.oliveira@colegioexemplo.edu.br",
                "Lucas Henrique Oliveira",
                User.Role.STUDENT,
            ),
            "student3": (
                "beatriz.souza@colegioexemplo.edu.br",
                "Beatriz Mendes Souza",
                User.Role.STUDENT,
            ),
            "guardian": (
                "responsavel@colegioexemplo.edu.br",
                "Fernanda Costa Ferreira",
                User.Role.GUARDIAN,
            ),
        }
        result = {}
        for key, (email, name, role) in specs.items():
            user = User.objects.filter(email=email).first()
            if not user:
                user = User.objects.create_user(
                    email=email,
                    password=DEMO_PASSWORD,
                    name=name,
                    role=role,
                )
            result[key] = user
        return result

    def _seed_professor(self, user, subject):
        obj, _ = Professor.objects.get_or_create(
            user=user,
            defaults={
                "full_name": user.name,
                "phone_number": "(11) 98765-4321",
                "cpf": "11144477735",
                "birthday": date(1984, 5, 14),
                "address": "01310100",
                "subject": subject,
            },
        )
        return obj

    def _seed_student(self, user, group):
        obj, _ = Student.objects.get_or_create(
            user=user,
            defaults={
                "full_name": user.name,
                "registration_number": "202601",
                "phone_number": "(11) 97654-3210",
                "cpf": "52998224725",
                "birthday": date(2010, 8, 22),
                "address": "01310200",
                "group": group,
            },
        )
        return obj

    def _seed_extra_student(
        self, user, group, registration_number, phone_number, cpf, birthday
    ):
        obj, _ = Student.objects.get_or_create(
            user=user,
            defaults={
                "full_name": user.name,
                "registration_number": registration_number,
                "phone_number": phone_number,
                "cpf": cpf,
                "birthday": birthday,
                "address": "01310200",
                "group": group,
            },
        )
        return obj

    def _seed_guardian(self, user, student):
        obj, _ = Guardian.objects.get_or_create(
            user=user,
            defaults={
                "full_name": user.name,
                "student": student,
                "phone_number": "(11) 99123-4567",
                "cpf": "39053344705",
                "birthday": date(1981, 3, 19),
                "address": "01310200",
            },
        )
        return obj

    def _seed_lessons(self, groups, professor, subjects):
        created_lessons = []
        for group_idx, group in enumerate(groups[:2]):
            for day in range(1, 6):
                for period in range(1, 7):
                    subject = subjects[(day + period + group_idx - 2) % len(subjects)]
                    lesson, _ = Lesson.objects.get_or_create(
                        group=group,
                        day=day,
                        time=period,
                        defaults={
                            "professor": professor,
                            "subject": subject,
                        },
                    )
                    created_lessons.append(lesson)
        return created_lessons

    def _seed_grades_and_presence(self, student, subjects):
        current_year = timezone.localdate().year
        sample_scores = [8.5, 9.0, 8.2, 8.8]
        for subj_idx, subject in enumerate(subjects[:4]):
            for bim_idx, bimester in enumerate(["1B", "2B", "3B", "4B"]):
                score = min(10.0, max(5.5, sample_scores[bim_idx] - subj_idx * 0.3))
                Grade.objects.get_or_create(
                    student=student,
                    subject=subject,
                    year=current_year,
                    bimester=bimester,
                    defaults={"value": round(score, 1)},
                )

        today = timezone.localdate()
        for offset in range(1, 6):
            Presence.objects.get_or_create(
                student=student,
                date=today - timedelta(days=offset),
                defaults={"presence": offset != 4},
            )

    def _seed_extra_student_academics(self, student2, student3, subjects, staff_user):
        current_year = timezone.localdate().year
        today = timezone.localdate()

        # Student 2: needs attention (low grades + >25% absences + 1 warning)
        low_scores = [5.0, 5.5, 4.8, 5.8]
        for subj_idx, subject in enumerate(subjects[:4]):
            for bim_idx, bimester in enumerate(["1B", "2B", "3B", "4B"]):
                score = min(10.0, max(3.5, low_scores[bim_idx] - subj_idx * 0.2))
                Grade.objects.get_or_create(
                    student=student2,
                    subject=subject,
                    year=current_year,
                    bimester=bimester,
                    defaults={"value": round(score, 1)},
                )

        for offset in range(1, 6):
            Presence.objects.get_or_create(
                student=student2,
                date=today - timedelta(days=offset),
                defaults={"presence": offset not in (2, 4)},
            )

        Warning.objects.get_or_create(
            student=student2,
            date=today - timedelta(days=3),
            defaults={
                "reason": "Atrasos recorrentes no início do primeiro horário letivo.",
                "issued_by": staff_user,
            },
        )

        # Student 3: steady performance and 100% presence
        mid_scores = [7.4, 7.8, 7.2, 7.6]
        for subj_idx, subject in enumerate(subjects[:4]):
            for bim_idx, bimester in enumerate(["1B", "2B", "3B", "4B"]):
                score = min(10.0, max(6.0, mid_scores[bim_idx] + subj_idx * 0.1))
                Grade.objects.get_or_create(
                    student=student3,
                    subject=subject,
                    year=current_year,
                    bimester=bimester,
                    defaults={"value": round(score, 1)},
                )

        for offset in range(1, 6):
            Presence.objects.get_or_create(
                student=student3,
                date=today - timedelta(days=offset),
                defaults={"presence": True},
            )

    def _seed_events_and_agenda(self, subjects):
        today = timezone.localdate()
        events_data = [
            (
                "Conselho de Classe — 4º Bimestre",
                "Reunião pedagógica para fechamento de médias e acompanhamento dos estudantes.",
                "Auditório Principal",
                today + timedelta(days=2),
                today + timedelta(days=2),
                time(8, 0),
                time(12, 0),
                False,
            ),
            (
                "Mostra Cultural e Científica",
                "Exposição dos projetos interdisciplinares desenvolvidos pelas turmas.",
                "Pátio Central e Laboratórios",
                today + timedelta(days=5),
                today + timedelta(days=6),
                time(9, 0),
                time(16, 30),
                True,
            ),
            (
                "Entrega de Boletins e Atendimento às Famílias",
                "Plantão de atendimento da coordenação e entrega oficial dos boletins.",
                "Salas de Aula — Bloco A",
                today + timedelta(days=9),
                today + timedelta(days=9),
                time(8, 30),
                time(17, 0),
                False,
            ),
        ]
        for (
            title,
            description,
            location,
            start_date,
            end_date,
            start_time,
            end_time,
            allow_reg,
        ) in events_data:
            Event.objects.get_or_create(
                title=title,
                defaults={
                    "description": description,
                    "location": location,
                    "start_date": start_date,
                    "end_date": end_date,
                    "start_time": start_time,
                    "end_time": end_time,
                    "allow_registration": allow_reg,
                    "max_participants": 120 if allow_reg else None,
                },
            )

        agenda_data = [
            (
                "Avaliação Bimestral de Funções e Geometria",
                subjects[0],
                "Capítulos 8 e 9 do livro didático. Permitido uso de régua e compasso.",
                today + timedelta(days=2),
                time(8, 0),
            ),
            (
                "Entrega de Redação Dissertativo-Argumentativa",
                subjects[1],
                "Texto final revisado em folha pautada oficial (25 a 30 linhas).",
                today + timedelta(days=4),
                time(10, 30),
            ),
            (
                "Relatório Prático de Óptica Geométrica",
                subjects[2],
                "Análise dos experimentos realizados no Laboratório de Física.",
                today + timedelta(days=6),
                time(13, 30),
            ),
            (
                "Seminário: República e Cidadania no Brasil",
                subjects[3],
                "Apresentação em grupo de 15 minutos com apoio visual.",
                today + timedelta(days=8),
                time(9, 40),
            ),
        ]
        for title, subject, description, item_date, item_time in agenda_data:
            AgendaItem.objects.get_or_create(
                title=title,
                defaults={
                    "subject": subject,
                    "description": description,
                    "date": item_date,
                    "time": item_time,
                },
            )

    def _seed_rooms_and_resources(self):
        rooms = [
            ("Sala 101 — Bloco A", "CLASSROOM", 35, "Sala climatizada com lousa digital."),
            ("Laboratório de Ciências", "LABORATORY", 24, "Bancadas para Física, Química e Biologia."),
            ("Auditório Principal", "AUDITORIUM", 180, "Sistema de som e projeção multimídia."),
        ]
        for name, room_type, capacity, description in rooms:
            Room.objects.get_or_create(
                name=name,
                defaults={
                    "room_type": room_type,
                    "capacity": capacity,
                    "description": description,
                },
            )

        resources = [
            (
                "Projetor Multimídia Epson — Sala 102",
                "EQUIPMENT",
                "Projetor HDMI/VGA com suporte de teto e controle remoto.",
                "AVAILABLE",
            ),
            (
                "Chromebook Educacional #04",
                "COMPUTER",
                "Notebook para pesquisas em sala e atividades digitais.",
                "IN_USE",
            ),
            (
                "Coleção Fundamentos da Matemática Elementar",
                "BOOK",
                "Volumes 1 a 11 disponíveis para consulta na biblioteca.",
                "AVAILABLE",
            ),
            (
                "Microscópio Binocular Óptico #02",
                "EQUIPMENT",
                "Em calibração de lentes pela equipe técnica.",
                "MAINTENANCE",
            ),
        ]
        for name, rtype, description, rstatus in resources:
            Resource.objects.get_or_create(
                name=name,
                defaults={
                    "resource_type": rtype,
                    "description": description,
                    "status": rstatus,
                },
            )

    def _seed_notifications(self, users):
        recipients = list(users.values())
        root_user = User.objects.filter(role=User.Role.SUPERUSER).first()
        if root_user:
            recipients.append(root_user)

        notifications = [
            (
                "GRADE",
                "Notas do 4º Bimestre publicadas",
                "As notas de Matemática e Língua Portuguesa já estão disponíveis para consulta no boletim.",
                False,
            ),
            (
                "EVENT",
                "Convite: Mostra Cultural e Científica",
                "Convidamos estudantes e famílias para a Mostra Cultural no Pátio Central.",
                False,
            ),
            (
                "GENERAL",
                "Período de rematrícula aberto",
                "A secretaria escolar está recebendo documentação de segunda a sexta, das 07h30 às 17h30.",
                True,
            ),
        ]
        for user in recipients:
            for ntype, title, message, read in notifications:
                Notification.objects.get_or_create(
                    recipient=user,
                    title=title,
                    defaults={
                        "notification_type": ntype,
                        "message": message,
                        "read": read,
                    },
                )

    def _seed_weekly_plans(self, professor, lessons):
        today = timezone.localdate()
        monday = today - timedelta(days=today.weekday())
        for lesson in lessons[:3]:
            WeeklyLessonPlan.objects.get_or_create(
                lesson=lesson,
                week_start_date=monday,
                defaults={
                    "professor": professor,
                    "planning_content": f"Revisão orientada e resolução de exercícios de {lesson.subject.full_name}.",
                    "objectives": "Consolidar os conceitos essenciais do bimestre.",
                    "resources_needed": "Quadro branco, lista impressa e projetor.",
                    "notes": "Acompanhar dúvidas individuais durante a aula.",
                },
            )
