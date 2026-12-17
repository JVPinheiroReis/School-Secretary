import type { SubjectCompactProps } from './subject'

export interface ProfessorProps {
    id: number
    user: number
    full_name: string
    phone_number: string
    email: string
    cpf: string
    birthday: string
    address: string
    subject: number
    subject_details?: SubjectCompactProps
    photoUrl?: string
    created_at: string
}

export type ProfessorPostProps = Omit<
    ProfessorProps,
    'id' | 'created_at' | 'subject_details' | 'user'
>

export interface ProfessorCompactProps {
    id: number
    full_name: string
    email: string
}
