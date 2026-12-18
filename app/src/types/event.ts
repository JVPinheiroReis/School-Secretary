export interface EventProps {
    id: number
    title: string
    description: string
    location: string
    start_date: string
    end_date: string
    start_time: string
    end_time: string
    allow_registration?: boolean
    max_participants?: number | null
    registrations_count?: number
    created_at: string
    updated_at: string
}

export type EventPostProps = Omit<
    EventProps,
    'id' | 'created_at' | 'updated_at' | 'registrations_count'
>

export interface EventParticipantProps {
    id: number
    student_id: number
    student_name: string
    registration_number: string
    group: string | null
    registration_date: string
}
