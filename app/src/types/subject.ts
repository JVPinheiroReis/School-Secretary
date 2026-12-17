export interface SubjectProps {
    id: number
    short_name: string
    full_name: string
    created_at: string
}

export type SubjectPostProps = Omit<SubjectProps, 'id' | 'created_at'>

export interface SubjectCompactProps {
    id: number
    short_name: string
    full_name: string
}
