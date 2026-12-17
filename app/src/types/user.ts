import type { GuardianProps } from './guardian'
import type { ProfessorProps } from './professor'
import type { StudentProps } from './student'

export const UserRole = {
    STUDENT: 'STUDENT',
    GUARDIAN: 'GUARDIAN',
    PROFESSOR: 'PROFESSOR',
    STAFF: 'STAFF',
    SUPERUSER: 'SUPERUSER',
} as const

export type UserRole = (typeof UserRole)[keyof typeof UserRole]

export interface UserProps {
    id: number
    email: string
    name: string
    role: UserRole
    is_staff: boolean
    is_superuser: boolean
    is_active: boolean
    profile_details?: StudentProps | GuardianProps | ProfessorProps
}

export type UserPostProps = Omit<
    UserProps,
    'id' | 'is_staff' | 'is_active' | 'profile_details'
> & {
    password?: string
    profile?: StudentProps | GuardianProps | ProfessorProps
}
