export interface NotificationProps {
    id: number
    recipient: number
    recipient_name?: string
    recipient_email?: string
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
    read_at?: string | null
    channels?: string
    requires_confirmation?: boolean
    batch_key?: string
    created_at: string
}

export interface NotificationPreferenceProps {
    email_enabled: boolean
    web_push_enabled: boolean
    whatsapp_enabled: boolean
    whatsapp_number: string
    notify_grades: boolean
    notify_absences: boolean
    notify_occurrences: boolean
    notify_agenda: boolean
    notify_events: boolean
}

export interface NotificationReadReceiptBatch {
    batch_key: string
    title: string
    notification_type: string
    requires_confirmation: boolean
    created_at: string
    total_recipients: number
    read_count: number
    recipients: {
        name: string
        email: string
        role: string
        read: boolean
        read_at: string | null
    }[]
}
