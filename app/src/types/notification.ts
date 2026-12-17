export interface NotificationProps {
    id: number
    recipient: number
    recipient_name?: string
    notification_type:
        | 'GRADE'
        | 'ABSENCE'
        | 'WARNING'
        | 'SUSPENSION'
        | 'EVENT'
        | 'ASSIGNMENT'
        | 'EXAM'
        | 'PAYMENT'
        | 'GENERAL'
    title: string
    message: string
    read: boolean
    created_at: string
}
