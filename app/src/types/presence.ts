import type { StudentCompactProps } from './student'

export interface PresenceCompactProps {
    id: number
    date: string
    presence: boolean
}

export interface PresenceProps {
    id: number
    student: number
    student_details?: StudentCompactProps
    date: string
    presence: boolean
    created_at: string
}

export type PresencePostProps = Omit<
    PresenceProps,
    'id' | 'created_at' | 'student_details'
>
