import type { StudentCompactProps } from './student'

export interface GuardianProps {
    id: number
    user: number
    full_name: string
    student: number
    student_details?: StudentCompactProps
    phone_number: string
    email: string
    cpf: string
    birthday: string
    address: string
    photoUrl?: string
    created_at: string
}

export type GuardianPostProps = Omit<
    GuardianProps,
    'id' | 'created_at' | 'user' | 'student_details'
>

export interface GuardianCompactProps {
    id: number
    full_name: string
    phone_number: string
}
