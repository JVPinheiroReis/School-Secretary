export enum ResourceType {
    COMPUTER = 'COMPUTER',
    BOOK = 'BOOK',
    EQUIPMENT = 'EQUIPMENT',
    OTHER = 'OTHER',
}

export enum ResourceStatus {
    AVAILABLE = 'AVAILABLE',
    IN_USE = 'IN_USE',
    MAINTENANCE = 'MAINTENANCE',
    UNAVAILABLE = 'UNAVAILABLE',
}

export interface ResourceProps {
    id: number
    name: string
    resource_type: ResourceType
    description?: string
    status: ResourceStatus
    created_at: string
}

export interface ResourceLoanProps {
    id: number
    resource: number
    resource_details?: { id: number; name: string }
    student: number
    student_details?: { id: number; full_name: string }
    loan_date: string
    return_date: string
    actual_return_date?: string
    created_at: string
}
