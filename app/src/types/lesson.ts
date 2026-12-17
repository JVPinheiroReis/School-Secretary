import type { GroupCompactProps } from './group'
import type { ProfessorCompactProps } from './professor'
import type { SubjectCompactProps } from './subject'

export interface LessonProps {
    id: number
    group: number
    group_details?: GroupCompactProps
    professor: number
    professor_details?: ProfessorCompactProps
    subject: number
    subject_details?: SubjectCompactProps
    time: number
    day: number
    created_at: string
}

export type LessonPostProps = Omit<
    LessonProps,
    | 'id'
    | 'created_at'
    | 'group_details'
    | 'professor_details'
    | 'subject_details'
>
