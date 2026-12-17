import type { StudentCompactProps } from './student'

export interface SchoolRecordProps {
    id: number
    student: number
    student_details?: StudentCompactProps
    description: string
    created_at: string
}

export type SchoolRecordPostProps = Omit<
    SchoolRecordProps,
    'id' | 'created_at' | 'student_details'
>
