export interface SubjectPerformanceItem {
    subject: string
    average_grade: number | null
    students_evaluated: number
}

export interface StudentPerformanceItem {
    student_id: number
    student_name: string
    registration_number: string
    average_grade: number | null
    total_days: number
    absences: number
    attendance_rate: number | null
    absence_rate: number
}

export interface HighAbsenceStudentItem {
    student_id: number
    student_name: string
    absence_rate: number
}

export interface GroupPerformanceReport {
    group: string
    total_students: number
    subjects_performance: SubjectPerformanceItem[]
    students_performance?: StudentPerformanceItem[]
    attendance: {
        overall_absence_rate: number
        students_with_high_absences: HighAbsenceStudentItem[]
        total_absences: number
    }
    discipline: {
        total_warnings: number
        total_suspensions: number
    }
}

export interface StudentAcademicReportSubjectGrades {
    grades: {
        '1B': number | null
        '2B': number | null
        '3B': number | null
        '4B': number | null
    }
    average: number | null
}

export interface StudentAcademicReport {
    student_id: number
    student_name: string
    registration_number: string
    group: string | null
    grades: Record<string, StudentAcademicReportSubjectGrades>
    attendance: {
        total_days: number
        presences: number
        absences: number
        absence_rate: number
        needs_attention: boolean
    }
    discipline: {
        warnings_count: number
        suspensions_count: number
        recent_warnings: {
            date: string
            reason: string
            issued_by: string | null
        }[]
        recent_suspensions: {
            start_date: string
            end_date: string
            reason: string
            issued_by: string | null
        }[]
    }
}

export type AttentionReason =
    'HIGH_ABSENCE_RATE' | 'LOW_GRADES' | 'OVERDUE_PAYMENT'

export type AttentionPriority = 'HIGH' | 'MEDIUM' | 'LOW'

export interface StudentAttentionItem {
    student_id: number
    student_name: string
    guardians: string[]
    reason: AttentionReason
    details: string
    priority: AttentionPriority
}

export interface AbsenceReportItem {
    student_id: number
    student_name: string
    total_days: number
    absences: number
    absence_rate: number
    needs_notification: boolean
}
