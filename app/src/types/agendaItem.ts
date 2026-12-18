import type { SubjectCompactProps } from './subject'

export type AgendaCategory = 'ACTIVITY' | 'EXAM' | 'ASSIGNMENT' | 'HOLIDAY'

export interface AgendaItemProps {
    id: number
    title: string
    subject: number | null
    subject_details?: SubjectCompactProps
    category?: AgendaCategory
    description: string
    date: string
    time: string
    attachment?: string | null
    external_link?: string
    submissions_count?: number
    created_at: string
    updated_at: string
}

export type AgendaItemPostProps = Omit<
    AgendaItemProps,
    'id' | 'created_at' | 'updated_at' | 'subject_details' | 'submissions_count'
>

export interface AssignmentSubmissionProps {
    id: number
    agenda_item: number
    agenda_title?: string
    student: number
    student_name?: string
    file?: string | null
    link: string
    notes: string
    status: 'SUBMITTED' | 'GRADED'
    score: number | null
    feedback: string
    submitted_at: string
    updated_at: string
}
