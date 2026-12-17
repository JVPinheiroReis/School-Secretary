import type { AgendaItemProps } from '@/types/agendaItem'
import type { EventProps } from '@/types/event'
import type { DailyLessonsViewProps, GroupProps } from '@/types/group'
import type { LessonProps } from '@/types/lesson'
import type { NotificationProps } from '@/types/notification'
import type { ProfessorProps } from '@/types/professor'
import {
    type ResourceLoanProps,
    type ResourceProps,
    ResourceStatus,
    ResourceType,
} from '@/types/resources'
import type { StudentProps } from '@/types/student'
import type { SubjectCompactProps } from '@/types/subject'
import { type UserProps, UserRole } from '@/types/user'
import type { WeeklyLessonPlanProps } from '@/types/weeklyLessonPlan'

const DEMO_SUBJECTS: SubjectCompactProps[] = [
    { id: 1, short_name: 'MAT', full_name: 'Matemática' },
    { id: 2, short_name: 'PORT', full_name: 'Língua Portuguesa' },
    { id: 3, short_name: 'FIS', full_name: 'Física' },
    { id: 4, short_name: 'HIST', full_name: 'História' },
    { id: 5, short_name: 'BIO', full_name: 'Biologia' },
    { id: 6, short_name: 'ING', full_name: 'Língua Inglesa' },
]

export const MOCK_GROUPS: GroupProps[] = [
    {
        id: 1,
        full_name: '9º Ano A — Ensino Fundamental',
        short_name: '9ºA',
        itinerary: 1,
        itinerary_details: {
            id: 1,
            short_name: 'EF-II',
            full_name: 'Ensino Fundamental II',
        },
        created_at: '2026-01-15T08:00:00Z',
    },
    {
        id: 2,
        full_name: '1º Ano A — Ensino Médio',
        short_name: '1ºEM',
        itinerary: 2,
        itinerary_details: {
            id: 2,
            short_name: 'CNT',
            full_name: 'Ciências da Natureza e Tecnologias',
        },
        created_at: '2026-01-15T08:00:00Z',
    },
    {
        id: 3,
        full_name: '2º Ano A — Ensino Médio',
        short_name: '2ºEM',
        itinerary: 3,
        itinerary_details: {
            id: 3,
            short_name: 'CHSA',
            full_name: 'Ciências Humanas e Sociais Aplicadas',
        },
        created_at: '2026-01-15T08:00:00Z',
    },
]

export const MOCK_PROFESSOR: ProfessorProps = {
    id: 1,
    user: 2,
    full_name: 'Prof. Carlos Eduardo Almeida',
    phone_number: '(11) 98765-4321',
    email: 'carlos.almeida@colegioexemplo.edu.br',
    cpf: '12345678909',
    birthday: '1984-05-14',
    address: '01310-100',
    subject: 1,
    subject_details: DEMO_SUBJECTS[0],
    created_at: '2026-01-10T09:00:00Z',
}

export const MOCK_STUDENT: StudentProps = {
    id: 1,
    user: 3,
    full_name: 'Mariana Costa Ferreira',
    registration_number: '202601',
    phone_number: '(11) 97654-3210',
    email: 'mariana.ferreira@colegioexemplo.edu.br',
    cpf: '52998224725',
    birthday: '2010-08-22',
    address: '01310-200',
    group: 1,
    group_details: {
        id: 1,
        short_name: '9ºA',
        full_name: '9º Ano A — Ensino Fundamental',
    },
    grades_details: [
        { subject: 'Matemática', grades: [8.5, 9.0, 8.8, 9.2] },
        { subject: 'Língua Portuguesa', grades: [9.0, 8.5, 9.2, 8.8] },
        { subject: 'Física', grades: [7.5, 8.0, 7.8, 8.2] },
        { subject: 'História', grades: [8.0, 8.4, 8.6, 9.0] },
    ],
    presence_details: [
        { id: 1, date: '2026-12-14', presence: true },
        { id: 2, date: '2026-12-15', presence: true },
        { id: 3, date: '2026-12-16', presence: true },
    ],
    guardians_details: [
        {
            id: 1,
            full_name: 'Fernanda Costa Ferreira',
            phone_number: '(11) 99123-4567',
        },
    ],
    created_at: '2026-01-12T10:00:00Z',
}

export const MOCK_USER: UserProps = {
    id: 3,
    email: MOCK_STUDENT.email,
    name: MOCK_STUDENT.full_name,
    role: UserRole.STUDENT,
    is_staff: false,
    is_superuser: false,
    is_active: true,
    profile_details: MOCK_STUDENT,
}

export const MOCK_EVENTS: EventProps[] = [
    {
        id: 1,
        title: 'Conselho de Classe — 4º Bimestre',
        description:
            'Reunião pedagógica para fechamento das médias finais e acompanhamento individualizado dos estudantes.',
        location: 'Auditório Principal',
        start_date: '2026-12-18',
        end_date: '2026-12-18',
        start_time: '08:00',
        end_time: '12:00',
        created_at: '2026-11-20T10:00:00Z',
        updated_at: '2026-11-20T10:00:00Z',
    },
    {
        id: 2,
        title: 'Mostra Cultural e Científica',
        description:
            'Exposição dos projetos interdisciplinares desenvolvidos pelas turmas do Ensino Fundamental e Médio.',
        location: 'Pátio Central e Laboratórios',
        start_date: '2026-12-21',
        end_date: '2026-12-22',
        start_time: '09:00',
        end_time: '16:30',
        created_at: '2026-11-22T14:00:00Z',
        updated_at: '2026-11-22T14:00:00Z',
    },
    {
        id: 3,
        title: 'Entrega de Boletins e Atendimento às Famílias',
        description:
            'Plantão de atendimento da coordenação pedagógica e entrega oficial dos boletins do 4º bimestre.',
        location: 'Salas de Aula — Bloco A',
        start_date: '2026-12-23',
        end_date: '2026-12-23',
        start_time: '08:30',
        end_time: '17:00',
        created_at: '2026-11-25T09:00:00Z',
        updated_at: '2026-11-25T09:00:00Z',
    },
]

export const MOCK_AGENDA: AgendaItemProps[] = [
    {
        id: 1,
        title: 'Avaliação Bimestral de Funções e Geometria',
        subject: 1,
        subject_details: DEMO_SUBJECTS[0],
        description:
            'Capítulos 8 e 9 do livro didático. Permitido uso de régua e compasso.',
        date: '2026-12-18',
        time: '08:00',
        created_at: '2026-12-01T10:00:00Z',
        updated_at: '2026-12-01T10:00:00Z',
    },
    {
        id: 2,
        title: 'Entrega de Redação Dissertativo-Argumentativa',
        subject: 2,
        subject_details: DEMO_SUBJECTS[1],
        description:
            'Texto final revisado em folha pautada oficial (25 a 30 linhas).',
        date: '2026-12-19',
        time: '10:30',
        created_at: '2026-12-02T11:00:00Z',
        updated_at: '2026-12-02T11:00:00Z',
    },
    {
        id: 3,
        title: 'Relatório Prático de Óptica Geométrica',
        subject: 3,
        subject_details: DEMO_SUBJECTS[2],
        description:
            'Análise dos experimentos realizados no Laboratório de Física.',
        date: '2026-12-21',
        time: '13:30',
        created_at: '2026-12-03T15:00:00Z',
        updated_at: '2026-12-03T15:00:00Z',
    },
    {
        id: 4,
        title: 'Seminário: República e Cidadania no Brasil',
        subject: 4,
        subject_details: DEMO_SUBJECTS[3],
        description: 'Apresentação em grupo de 15 minutos com apoio visual.',
        date: '2026-12-22',
        time: '09:40',
        created_at: '2026-12-04T09:00:00Z',
        updated_at: '2026-12-04T09:00:00Z',
    },
]

export const MOCK_RESOURCES: ResourceProps[] = [
    {
        id: 1,
        name: 'Projetor Multimídia Epson — Sala 102',
        resource_type: ResourceType.EQUIPMENT,
        description: 'Projetor HDMI/VGA com suporte de teto e controle remoto.',
        status: ResourceStatus.AVAILABLE,
        created_at: '2026-02-01T08:00:00Z',
    },
    {
        id: 2,
        name: 'Chromebook Educacional #04',
        resource_type: ResourceType.COMPUTER,
        description: 'Notebook para pesquisas em sala e atividades digitais.',
        status: ResourceStatus.IN_USE,
        created_at: '2026-02-01T08:00:00Z',
    },
    {
        id: 3,
        name: 'Coleção Fundamentos da Matemática Elementar',
        resource_type: ResourceType.BOOK,
        description: 'Volumes 1 a 11 disponíveis para consulta na biblioteca.',
        status: ResourceStatus.AVAILABLE,
        created_at: '2026-02-05T10:00:00Z',
    },
    {
        id: 4,
        name: 'Microscópio Binocular Óptico #02',
        resource_type: ResourceType.EQUIPMENT,
        description: 'Em calibração de lentes pela equipe técnica.',
        status: ResourceStatus.MAINTENANCE,
        created_at: '2026-02-10T11:30:00Z',
    },
]

export const MOCK_RESOURCE_LOANS: ResourceLoanProps[] = [
    {
        id: 1,
        resource: 2,
        student: 1,
        loan_date: '2026-12-10',
        return_date: '2026-12-20',
        created_at: '2026-12-10T09:00:00Z',
    },
]

export const MOCK_NOTIFICATIONS: NotificationProps[] = [
    {
        id: 1,
        recipient: 3,
        recipient_name: MOCK_STUDENT.full_name,
        notification_type: 'GRADE',
        title: 'Notas do 4º Bimestre publicadas',
        message:
            'As notas de Matemática e Língua Portuguesa do 4º bimestre já estão disponíveis para consulta no boletim.',
        read: false,
        created_at: '2026-12-16T14:30:00Z',
    },
    {
        id: 2,
        recipient: 3,
        recipient_name: MOCK_STUDENT.full_name,
        notification_type: 'EVENT',
        title: 'Convite: Mostra Cultural e Científica',
        message:
            'Convidamos estudantes e famílias para a Mostra Cultural nos dias 21 e 22 de dezembro no Pátio Central.',
        read: false,
        created_at: '2026-12-15T10:15:00Z',
    },
    {
        id: 3,
        recipient: 3,
        recipient_name: MOCK_STUDENT.full_name,
        notification_type: 'GENERAL',
        title: 'Período de rematrícula 2027',
        message:
            'A secretaria escolar está recebendo a documentação de rematrícula de segunda a sexta, das 07h30 às 17h30.',
        read: true,
        created_at: '2026-12-10T08:00:00Z',
    },
]

const WEEKDAY_NAMES = [
    'Segunda-feira',
    'Terça-feira',
    'Quarta-feira',
    'Quinta-feira',
    'Sexta-feira',
]

export function getMockLessons(): LessonProps[] {
    const lessons: LessonProps[] = []
    let nextId = 1
    for (let day = 1; day <= 5; day++) {
        for (let time = 1; time <= 6; time++) {
            const subject =
                DEMO_SUBJECTS[(day + time - 2) % DEMO_SUBJECTS.length]
            lessons.push({
                id: nextId++,
                group: 1,
                group_details: {
                    id: 1,
                    short_name: '9ºA',
                    full_name: '9º Ano A — Ensino Fundamental',
                },
                professor: MOCK_PROFESSOR.id,
                professor_details: {
                    id: MOCK_PROFESSOR.id,
                    full_name: MOCK_PROFESSOR.full_name,
                    email: MOCK_PROFESSOR.email,
                },
                subject: subject.id,
                subject_details: subject,
                day,
                time,
                created_at: '2026-01-20T08:00:00Z',
            })
        }
    }
    return lessons
}

export function getMockGroupLessons(): DailyLessonsViewProps[] {
    const allLessons = getMockLessons()
    return WEEKDAY_NAMES.map((dayName, idx) => {
        const dayNumber = idx + 1
        return {
            day: dayName,
            lessons: allLessons.filter((l) => l.day === dayNumber),
        }
    })
}

export function getMockWeeklyLessonPlans(): WeeklyLessonPlanProps[] {
    const lessons = getMockLessons().slice(0, 3)
    return lessons.map((lesson, idx) => ({
        id: idx + 1,
        professor: MOCK_PROFESSOR.id,
        professor_details: {
            id: MOCK_PROFESSOR.id,
            full_name: MOCK_PROFESSOR.full_name,
            email: MOCK_PROFESSOR.email,
        },
        lesson: lesson.id,
        lesson_details: lesson,
        week_start_date: '2026-12-14',
        planning_content: `Revisão orientada e resolução de exercícios de ${lesson.subject_details?.full_name}.`,
        objectives:
            'Consolidar os conceitos essenciais trabalhados ao longo do 4º bimestre.',
        resources_needed: 'Quadro branco, lista impressa e projetor.',
        notes: 'Acompanhar dúvidas individuais durante a aula.',
        created_at: '2026-12-11T10:00:00Z',
        updated_at: '2026-12-11T10:00:00Z',
    }))
}
