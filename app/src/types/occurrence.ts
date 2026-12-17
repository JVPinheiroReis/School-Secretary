import type { StudentCompactProps } from './student'

export interface WarningProps {
    id: number
    student: number
    student_details?: StudentCompactProps
    reason: string
    date: string
    issued_by?: number | null
    issued_by_name?: string | null
    created_at: string
}

export interface WarningPostProps {
    student: number
    reason: string
    date: string
}

export interface SuspensionProps {
    id: number
    student: number
    student_details?: StudentCompactProps
    reason: string
    start_date: string
    end_date: string
    issued_by?: number | null
    issued_by_name?: string | null
    created_at: string
}

export interface SuspensionPostProps {
    student: number
    reason: string
    start_date: string
    end_date: string
}
