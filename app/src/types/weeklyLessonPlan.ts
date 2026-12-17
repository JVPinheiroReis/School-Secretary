import type { LessonProps } from './lesson'
import type { ProfessorCompactProps } from './professor'

export interface WeeklyLessonPlanProps {
    id: number
    professor: number
    professor_details?: ProfessorCompactProps
    lesson: number
    lesson_details?: LessonProps
    week_start_date: string
    planning_content: string
    objectives: string
    resources_needed: string
    notes: string
    created_at: string
    updated_at: string
}

export type WeeklyLessonPlanPostProps = Omit<
    WeeklyLessonPlanProps,
    'id' | 'created_at' | 'updated_at' | 'professor_details' | 'lesson_details'
>
