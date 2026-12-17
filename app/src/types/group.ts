import type { ItineraryCompactProps } from './itinerary'
import type { LessonProps } from './lesson'

export interface GroupProps {
    id: number
    full_name: string
    short_name: string
    itinerary: number
    itinerary_details?: ItineraryCompactProps
    created_at: string
}

export type GroupPostProps = Omit<
    GroupProps,
    'id' | 'created_at' | 'itinerary_details'
>

export interface GroupCompactProps {
    id: number
    short_name: string
    full_name: string
}

export interface DailyLessonsViewProps {
    day: string | number
    lessons: (LessonProps | null)[]
}
