import type { GuardianCompactProps } from './guardian'
import type { StudentCompactProps } from './student'

export interface ContractProps {
    id: number
    guardian: number
    guardian_details?: GuardianCompactProps
    student: number
    student_details?: StudentCompactProps
    created_at: string
}

export type ContractPostProps = Omit<
    ContractProps,
    'id' | 'created_at' | 'guardian_details' | 'student_details'
>
