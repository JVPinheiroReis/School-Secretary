import type { GroupCompactProps } from './group'
import type { GuardianCompactProps } from './guardian'
import type { PresenceCompactProps } from './presence'

export interface StudentSubjectGradesProps {
    subject: string
    grades: (number | null)[]
}

export interface StudentCompactProps {
    id: number
    full_name: string
    registration_number: string
}

export interface StudentProps {
    id: number
    user: number
    full_name: string
    registration_number: string
    phone_number: string
    email: string
    cpf: string
    birthday: string
    address: string
    group: number
    group_details?: GroupCompactProps
    grades_details?: StudentSubjectGradesProps[]
    presence_details?: PresenceCompactProps[]
    guardians_details?: GuardianCompactProps[]
    photoUrl?: string
    created_at: string
}

export type StudentPostProps = Omit<
    StudentProps,
    | 'id'
    | 'created_at'
    | 'user'
    | 'group_details'
    | 'grades_details'
    | 'presence_details'
    | 'guardians_details'
>
