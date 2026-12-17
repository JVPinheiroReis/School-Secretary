import { faker } from '@faker-js/faker'
import type {
    AbsenceReportItem,
    GroupPerformanceReport,
    StudentAcademicReport,
    StudentAttentionItem,
} from '@/types/academicReport'
import type { AgendaItemProps } from '@/types/agendaItem'
import type { BookProps } from '@/types/book'
import type { ButtonGridItemProps } from '@/types/buttonGrid'
import type { ContractProps } from '@/types/contract'
import type { DashboardLink } from '@/types/dashboardLink'
import type { EventProps } from '@/types/event'
import type { GradeCompactProps, GradeProps } from '@/types/grade'
import type { GroupCompactProps, GroupProps } from '@/types/group'
import type { GuardianCompactProps, GuardianProps } from '@/types/guardian'
import type { ItineraryCompactProps, ItineraryProps } from '@/types/itinerary'
import type { LessonProps } from '@/types/lesson'
import type { NotificationProps } from '@/types/notification'
import type { SuspensionProps, WarningProps } from '@/types/occurrence'
import type { PresenceCompactProps, PresenceProps } from '@/types/presence'
import type { ProfessorCompactProps, ProfessorProps } from '@/types/professor'
import {
    type ResourceLoanProps,
    type ResourceProps,
    ResourceStatus,
    ResourceType,
} from '@/types/resources'
import type { LinkObjectProps, SelectOptionProps } from '@/types/routeObject'
import type { SchoolRecordProps } from '@/types/schoolRecord'
import type {
    StudentCompactProps,
    StudentProps,
    StudentSubjectGradesProps,
} from '@/types/student'
import type { SubjectCompactProps, SubjectProps } from '@/types/subject'
import { type UserProps, UserRole } from '@/types/user'
import type { WeeklyLessonPlanProps } from '@/types/weeklyLessonPlan'

export function createFakeSubjectCompact(
    overrides?: Partial<SubjectCompactProps>,
): SubjectCompactProps {
    return {
        id: faker.number.int(),
        short_name: faker.string.alpha(3).toUpperCase(),
        full_name: faker.lorem.word(),
        ...overrides,
    }
}

export function createFakeSubject(
    overrides?: Partial<SubjectProps>,
): SubjectProps {
    return {
        id: faker.number.int(),
        short_name: faker.string.alpha(3).toUpperCase(),
        full_name: faker.lorem.word(),
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakeItineraryCompact(
    overrides?: Partial<ItineraryCompactProps>,
): ItineraryCompactProps {
    return {
        id: faker.number.int(),
        short_name: faker.lorem.words(2),
        full_name: faker.lorem.words(3),
        ...overrides,
    }
}

export function createFakeItinerary(
    overrides?: Partial<ItineraryProps>,
): ItineraryProps {
    return {
        id: faker.number.int(),
        full_name: faker.lorem.words(3),
        short_name: faker.lorem.words(2),
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakeGroupCompact(
    overrides?: Partial<GroupCompactProps>,
): GroupCompactProps {
    return {
        id: faker.number.int(),
        short_name: faker.lorem.words(2),
        full_name: faker.lorem.words(3),
        ...overrides,
    }
}

export function createFakeGroup(overrides?: Partial<GroupProps>): GroupProps {
    return {
        id: faker.number.int(),
        full_name: faker.lorem.words(3),
        short_name: faker.lorem.words(2),
        itinerary: faker.number.int(),
        itinerary_details: createFakeItineraryCompact(),
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakeGuardianCompact(
    overrides?: Partial<GuardianCompactProps>,
): GuardianCompactProps {
    return {
        id: faker.number.int(),
        full_name: faker.person.fullName(),
        phone_number: faker.phone.number(),
        ...overrides,
    }
}

export function createFakePresenceCompact(
    overrides?: Partial<PresenceCompactProps>,
): PresenceCompactProps {
    return {
        id: faker.number.int(),
        date: faker.date.past().toISOString().split('T')[0],
        presence: faker.datatype.boolean(),
        ...overrides,
    }
}

export function createFakeStudentCompact(
    overrides?: Partial<StudentCompactProps>,
): StudentCompactProps {
    return {
        id: faker.number.int(),
        full_name: faker.person.fullName(),
        registration_number: faker.string.numeric(6),
        ...overrides,
    }
}

export function createFakeStudentSubjectGrades(
    overrides?: Partial<StudentSubjectGradesProps>,
): StudentSubjectGradesProps {
    return {
        subject: faker.lorem.word(),
        grades: Array.from({ length: 4 }, () =>
            faker.number.int({ min: 0, max: 10 }),
        ),
        ...overrides,
    }
}

export function createFakeStudent(
    overrides?: Partial<StudentProps>,
): StudentProps {
    return {
        id: faker.number.int(),
        user: faker.number.int(),
        full_name: faker.person.fullName(),
        registration_number: faker.string.numeric(6),
        phone_number: faker.phone.number(),
        email: faker.internet.email(),
        cpf: faker.string.numeric(11),
        birthday: faker.date.past({ years: 15 }).toISOString().split('T')[0],
        address: faker.location.zipCode(),
        group: faker.number.int(),
        group_details: createFakeGroupCompact(),
        grades_details: Array.from({ length: 4 }, () =>
            createFakeStudentSubjectGrades(),
        ),
        presence_details: Array.from(
            { length: faker.number.int({ min: 1, max: 4 }) },
            () => createFakePresenceCompact(),
        ),
        guardians_details: Array.from(
            { length: faker.number.int({ min: 1, max: 2 }) },
            () => createFakeGuardianCompact(),
        ),
        photoUrl: faker.image.avatar(),
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakeGuardian(
    overrides?: Partial<GuardianProps>,
): GuardianProps {
    return {
        id: faker.number.int(),
        user: faker.number.int(),
        full_name: faker.person.fullName(),
        student: faker.number.int(),
        student_details: createFakeStudentCompact(),
        phone_number: faker.phone.number(),
        email: faker.internet.email(),
        cpf: faker.string.numeric(11),
        birthday: faker.date.past({ years: 30 }).toISOString().split('T')[0],
        address: faker.location.zipCode(),
        photoUrl: faker.image.avatar(),
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakeProfessorCompact(
    overrides?: Partial<ProfessorCompactProps>,
): ProfessorCompactProps {
    return {
        id: faker.number.int(),
        full_name: faker.person.fullName(),
        email: faker.internet.email(),
        ...overrides,
    }
}

export function createFakeProfessor(
    overrides?: Partial<ProfessorProps>,
): ProfessorProps {
    return {
        id: faker.number.int(),
        user: faker.number.int(),
        full_name: faker.person.fullName(),
        phone_number: faker.phone.number(),
        email: faker.internet.email(),
        cpf: faker.string.numeric(11),
        birthday: faker.date.past({ years: 30 }).toISOString().split('T')[0],
        address: faker.location.zipCode(),
        subject: faker.number.int(),
        subject_details: createFakeSubjectCompact(),
        photoUrl: faker.image.avatar(),
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakeUser(overrides?: Partial<UserProps>): UserProps {
    const role =
        overrides?.role ??
        faker.helpers.arrayElement([
            UserRole.STUDENT,
            UserRole.GUARDIAN,
            UserRole.PROFESSOR,
            UserRole.STAFF,
            UserRole.SUPERUSER,
        ])
    const isStaff = role === UserRole.STAFF || role === UserRole.SUPERUSER
    const isSuperuser = role === UserRole.SUPERUSER

    return {
        id: faker.number.int(),
        email: faker.internet.email(),
        name: faker.person.fullName(),
        role,
        is_staff: isStaff,
        is_superuser: isSuperuser,
        is_active: true,
        profile_details: createFakeStudent(),
        ...overrides,
    }
}

export function createFakeAgendaItem(
    overrides?: Partial<AgendaItemProps>,
): AgendaItemProps {
    return {
        id: faker.number.int(),
        title: faker.lorem.sentence(),
        subject: faker.number.int(),
        subject_details: createFakeSubjectCompact(),
        description: faker.lorem.text(),
        date: faker.date.future().toISOString().split('T')[0],
        time: '09:00',
        created_at: faker.date.past().toISOString(),
        updated_at: faker.date.recent().toISOString(),
        ...overrides,
    }
}

export function createFakeEvent(overrides?: Partial<EventProps>): EventProps {
    return {
        id: faker.number.int(),
        title: faker.lorem.sentence(),
        description: faker.lorem.paragraph(),
        location: faker.location.streetAddress(),
        start_date: faker.date.future().toISOString().split('T')[0],
        end_date: faker.date.future().toISOString().split('T')[0],
        start_time: '08:00',
        end_time: '12:00',
        created_at: faker.date.past().toISOString(),
        updated_at: faker.date.recent().toISOString(),
        ...overrides,
    }
}

export function createFakeLesson(
    overrides?: Partial<LessonProps>,
): LessonProps {
    return {
        id: faker.number.int(),
        group: faker.number.int(),
        group_details: createFakeGroupCompact(),
        professor: faker.number.int(),
        professor_details: createFakeProfessorCompact(),
        subject: faker.number.int(),
        subject_details: createFakeSubjectCompact(),
        time: faker.number.int({ min: 1, max: 6 }),
        day: faker.number.int({ min: 1, max: 5 }),
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakeNotification(
    overrides?: Partial<NotificationProps>,
): NotificationProps {
    return {
        id: faker.number.int(),
        recipient: faker.number.int(),
        recipient_name: faker.person.fullName(),
        notification_type: faker.helpers.arrayElement([
            'GRADE',
            'ABSENCE',
            'WARNING',
            'SUSPENSION',
            'EVENT',
            'ASSIGNMENT',
            'EXAM',
            'PAYMENT',
            'GENERAL',
        ]),
        title: faker.lorem.words(4),
        message: faker.lorem.sentence(),
        read: faker.datatype.boolean(),
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakeResource(
    overrides?: Partial<ResourceProps>,
): ResourceProps {
    return {
        id: faker.number.int(),
        name: faker.commerce.productName(),
        resource_type: faker.helpers.arrayElement(Object.values(ResourceType)),
        description: faker.lorem.sentence(),
        status: faker.helpers.arrayElement(Object.values(ResourceStatus)),
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakeResourceLoan(
    overrides?: Partial<ResourceLoanProps>,
): ResourceLoanProps {
    return {
        id: faker.number.int(),
        resource: faker.number.int(),
        student: faker.number.int(),
        loan_date: '2026-12-01',
        return_date: '2026-12-15',
        actual_return_date: undefined,
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakeWeeklyLessonPlan(
    overrides?: Partial<WeeklyLessonPlanProps>,
): WeeklyLessonPlanProps {
    return {
        id: faker.number.int(),
        professor: faker.number.int(),
        professor_details: createFakeProfessorCompact(),
        lesson: faker.number.int(),
        lesson_details: createFakeLesson(),
        week_start_date: '2026-12-14',
        planning_content: faker.lorem.paragraph(),
        objectives: faker.lorem.sentence(),
        resources_needed: faker.lorem.words(5),
        notes: faker.lorem.sentence(),
        created_at: faker.date.past().toISOString(),
        updated_at: faker.date.recent().toISOString(),
        ...overrides,
    }
}

export function createFakeBook(overrides?: Partial<BookProps>): BookProps {
    return {
        id: faker.number.int(),
        name: faker.lorem.words(3),
        tenant: faker.number.int(),
        tenant_details: createFakeStudentCompact(),
        author: faker.person.fullName(),
        summary: faker.lorem.paragraph(),
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakeContract(
    overrides?: Partial<ContractProps>,
): ContractProps {
    return {
        id: faker.number.int(),
        guardian: faker.number.int(),
        guardian_details: createFakeGuardianCompact(),
        student: faker.number.int(),
        student_details: createFakeStudentCompact(),
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakeGradeCompact(
    year = 2026,
    overrides?: Partial<GradeCompactProps>,
): GradeCompactProps {
    return {
        id: faker.number.int(),
        student: faker.number.int(),
        subject: faker.number.int(),
        year,
        bimester: faker.helpers.arrayElement(['1B', '2B', '3B', '4B']),
        value: faker.number.int({ min: 0, max: 10 }),
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakeGrade(
    year = 2026,
    overrides?: Partial<GradeProps>,
): GradeProps {
    return {
        id: faker.number.int(),
        student: faker.number.int(),
        student_details: createFakeStudentCompact(),
        subject: faker.number.int(),
        subject_details: createFakeSubjectCompact(),
        year,
        bimester: faker.helpers.arrayElement(['1B', '2B', '3B', '4B']),
        value: faker.number.int({ min: 0, max: 10 }),
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakePresence(
    overrides?: Partial<PresenceProps>,
): PresenceProps {
    return {
        id: faker.number.int(),
        student: faker.number.int(),
        student_details: createFakeStudentCompact(),
        date: faker.date.past().toISOString().split('T')[0],
        presence: faker.datatype.boolean(),
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakeSchoolRecord(
    overrides?: Partial<SchoolRecordProps>,
): SchoolRecordProps {
    return {
        id: faker.number.int(),
        student: faker.number.int(),
        student_details: createFakeStudentCompact(),
        description: faker.lorem.paragraph(),
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakeButtonGridItem(
    overrides?: Partial<ButtonGridItemProps>,
): ButtonGridItemProps {
    return {
        id: faker.number.int(),
        title: faker.lorem.words(2),
        ...overrides,
    }
}

export function createFakeDashboardLink(
    overrides?: Partial<DashboardLink>,
): DashboardLink {
    return {
        title: faker.lorem.words(2),
        url: faker.internet.url(),
        ...overrides,
    }
}

export function createFakeLinkObject(
    overrides?: Partial<LinkObjectProps>,
): LinkObjectProps {
    return {
        title: faker.lorem.sentence(),
        url: faker.internet.url(),
        ...overrides,
    }
}

export function createFakeSelectOption(
    overrides?: Partial<SelectOptionProps>,
): SelectOptionProps {
    return {
        id: faker.number.int(),
        short_name: faker.lorem.words(2),
        full_name: faker.lorem.words(4),
        ...overrides,
    }
}

export const FakeUser: UserProps = {
    id: 1,
    email: 'test@example.com',
    name: 'Test User',
    role: UserRole.STUDENT,
    is_staff: false,
    is_superuser: false,
    is_active: true,
    profile_details: {
        id: 1,
        registration_number: '12345',
        cpf: '123.456.789-00',
        full_name: 'Test Student',
        phone_number: '11987654321',
        photoUrl: 'https://example.com/photo.jpg',
        birthday: '2000-01-01',
        group: 1,
        user: 1,
        created_at: '2023-01-01T00:00:00Z',
        grades_details: [],
        guardians_details: [],
        presence_details: [],
        group_details: {
            id: 1,
            full_name: 'Test Group',
            short_name: 'TG',
        },
        email: 'student@example.com',
        address: '123 Test Street',
    },
}

export function createFakeWarning(
    overrides?: Partial<WarningProps>,
): WarningProps {
    return {
        id: faker.number.int(),
        student: faker.number.int(),
        student_details: createFakeStudentCompact(),
        reason: faker.lorem.sentence(),
        date: '2026-12-14',
        issued_by: 1,
        issued_by_name: faker.person.fullName(),
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakeSuspension(
    overrides?: Partial<SuspensionProps>,
): SuspensionProps {
    return {
        id: faker.number.int(),
        student: faker.number.int(),
        student_details: createFakeStudentCompact(),
        reason: faker.lorem.sentence(),
        start_date: '2026-12-14',
        end_date: '2026-12-16',
        issued_by: 1,
        issued_by_name: faker.person.fullName(),
        created_at: faker.date.past().toISOString(),
        ...overrides,
    }
}

export function createFakeGroupPerformanceReport(
    overrides?: Partial<GroupPerformanceReport>,
): GroupPerformanceReport {
    return {
        group: '9º Ano A',
        total_students: 2,
        subjects_performance: [
            {
                subject: 'Matemática',
                average_grade: 7.5,
                students_evaluated: 2,
            },
            { subject: 'História', average_grade: 8.1, students_evaluated: 2 },
        ],
        students_performance: [
            {
                student_id: 1,
                student_name: 'Mariana Costa',
                registration_number: '202601',
                average_grade: 8.5,
                total_days: 10,
                absences: 0,
                attendance_rate: 100,
                absence_rate: 0,
            },
            {
                student_id: 2,
                student_name: 'Lucas Oliveira',
                registration_number: '202602',
                average_grade: 5.5,
                total_days: 10,
                absences: 3,
                attendance_rate: 70,
                absence_rate: 30,
            },
        ],
        attendance: {
            overall_absence_rate: 15,
            students_with_high_absences: [
                {
                    student_id: 2,
                    student_name: 'Lucas Oliveira',
                    absence_rate: 30,
                },
            ],
            total_absences: 3,
        },
        discipline: {
            total_warnings: 1,
            total_suspensions: 0,
        },
        ...overrides,
    }
}

export function createFakeStudentAcademicReport(
    overrides?: Partial<StudentAcademicReport>,
): StudentAcademicReport {
    return {
        student_id: 1,
        student_name: 'Mariana Costa',
        registration_number: '202601',
        group: '9º Ano A',
        grades: {
            Matemática: {
                grades: { '1B': 8.0, '2B': 8.5, '3B': 9.0, '4B': 8.5 },
                average: 8.5,
            },
        },
        attendance: {
            total_days: 10,
            presences: 9,
            absences: 1,
            absence_rate: 10,
            needs_attention: false,
        },
        discipline: {
            warnings_count: 0,
            suspensions_count: 0,
            recent_warnings: [],
            recent_suspensions: [],
        },
        ...overrides,
    }
}

export function createFakeStudentAttentionItem(
    overrides?: Partial<StudentAttentionItem>,
): StudentAttentionItem {
    return {
        student_id: 2,
        student_name: 'Lucas Oliveira',
        guardians: ['Responsável'],
        reason: 'HIGH_ABSENCE_RATE',
        details: 'Absence rate: 30.0%',
        priority: 'HIGH',
        ...overrides,
    }
}

export function createFakeAbsenceReportItem(
    overrides?: Partial<AbsenceReportItem>,
): AbsenceReportItem {
    return {
        student_id: 2,
        student_name: 'Lucas Oliveira',
        total_days: 10,
        absences: 3,
        absence_rate: 30,
        needs_notification: true,
        ...overrides,
    }
}
