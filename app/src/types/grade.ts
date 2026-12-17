import type { StudentCompactProps } from './student'
import type { SubjectCompactProps } from './subject'

export interface GradeCompactProps {
    id: number
    student: number
    subject: number
    year: number
    bimester: string
    value: number
    created_at: string
}

export interface GradeProps {
    id: number
    student: number
    student_details?: StudentCompactProps
    subject: number
    subject_details?: SubjectCompactProps
    year: number
    bimester: string
    value: number
    created_at: string
}

export type GradePostProps = Omit<
    GradeProps,
    'id' | 'created_at' | 'student_details' | 'subject_details'
>
