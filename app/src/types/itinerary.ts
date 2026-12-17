export interface ItineraryProps {
    id: number
    full_name: string
    short_name: string
    created_at: string
}

export type ItineraryPostProps = Omit<ItineraryProps, 'id' | 'created_at'>

export interface ItineraryCompactProps {
    id: number
    short_name: string
    full_name: string
}
