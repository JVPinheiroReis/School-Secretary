import type { StudentCompactProps } from './student'

export interface BookProps {
    id: number
    name: string
    tenant: number
    tenant_details?: StudentCompactProps
    author: string
    summary: string
    created_at: string
}

export type BookPostProps = Omit<
    BookProps,
    'id' | 'created_at' | 'tenant_details'
>
