// API URL configuration
const API_BASE = process.env.NEXT_PUBLIC_PUBLIC_API_HOST || `/api/`
const API_INTERNAL_BASE =
    process.env.NEXT_PUBLIC_PRIVATE_API_HOST || `http://localhost:8000/`

// Factory function to create routes based on a base URL
function createRoutes(base: string) {
    // Django apps base URLs as variables
    const usersUrl = `${base}users/`
    const studentsUrl = `${base}students/`
    const schoolUrl = `${base}school/`
    const resourcesUrl = `${base}resources/`

    return {
        // Main paths
        ADMIN: `${base}admin/`,
        USERS: usersUrl,
        STUDENTS: studentsUrl,
        SCHOOL: schoolUrl,
        RESOURCES: resourcesUrl,

        // USERS app subpaths
        USER_INFO: `${usersUrl}me/`,
        LOGIN: `${usersUrl}token/`,
        REFRESH: `${usersUrl}token/refresh/`,
        LOGOUT: `${usersUrl}token/logout/`,
        CHANGE_PASSWORD: `${usersUrl}change-password/`,
        PASSWORD_RESET: `${usersUrl}password-reset/`,
        PASSWORD_RESET_CONFIRM: `${usersUrl}password-reset/confirm/`,
        TWO_FACTOR_SETUP: `${usersUrl}2fa/setup/`,
        TWO_FACTOR_VERIFY: `${usersUrl}2fa/verify/`,
        TWO_FACTOR_DISABLE: `${usersUrl}2fa/disable/`,
        AUDIT_LOGS: `${usersUrl}audit-logs/`,

        // SCHOOL app subpaths
        GROUPS: `${schoolUrl}groups/`,
        GROUP_PERFORMANCE_REPORT: `${schoolUrl}groups/{id}/performance-report/`,
        GROUP_EFFICIENCY_ANALYSIS: `${schoolUrl}groups/{id}/efficiency-analysis/`,
        GLOBAL_SEARCH: `${schoolUrl}global-search/`,
        ITINERARIES: `${schoolUrl}itineraries/`,
        LESSONS: `${schoolUrl}lessons/`,
        PROFESSORS: `${schoolUrl}professors/`,
        SUBJECTS: `${schoolUrl}subjects/`,
        AGENDA: `${schoolUrl}agenda/`,
        AGENDA_PENDENTS: `${schoolUrl}agenda/pendents/`,
        SUBMISSIONS: `${schoolUrl}submissions/`,
        EVENTS: `${schoolUrl}events/`,
        EVENTS_PENDENTS: `${schoolUrl}events/pendents/`,
        EVENT_REGISTER: `${schoolUrl}events/{id}/register/`,
        EVENT_UNREGISTER: `${schoolUrl}events/{id}/unregister/`,
        EVENT_PARTICIPANTS: `${schoolUrl}events/{id}/participants/`,
        WEEKLY_PLANS: `${schoolUrl}weekly-plans/`,
        NOTIFICATIONS: `${schoolUrl}notifications/`,
        NOTIFICATIONS_MARK_READ: `${schoolUrl}notifications/{id}/mark-read/`,
        NOTIFICATIONS_MARK_ALL_READ: `${schoolUrl}notifications/mark-all-read/`,
        NOTIFICATIONS_SEND: `${schoolUrl}notifications/send/`,
        NOTIFICATIONS_READ_RECEIPTS: `${schoolUrl}notifications/read-receipts/`,
        NOTIFICATIONS_PREFERENCES: `${schoolUrl}notifications/preferences/`,
        NOTIFICATIONS_DISPATCH_ALERTS: `${schoolUrl}notifications/dispatch-alerts/`,

        // RESOURCES app subpaths
        RESOURCE_LOANS: `${resourcesUrl}loans/`,

        // STUDENTS app subpaths
        GRADES: `${studentsUrl}grades/`,
        GUARDIANS: `${studentsUrl}guardians/`,
        CONTRACTS: `${studentsUrl}contracts/`,
        CONTRACT_DOWNLOAD: `${studentsUrl}contracts/{id}/download-contract/`,
        PRESENCES: `${studentsUrl}presences/`,
        PRESENCES_ABSENCE_REPORT: `${studentsUrl}presences/absence-report/`,
        WARNINGS: `${studentsUrl}warnings/`,
        SUSPENSIONS: `${studentsUrl}suspensions/`,
        TUITIONS: `${studentsUrl}tuitions/`,
        TUITION_CHECKOUT: `${studentsUrl}tuitions/{id}/checkout/`,
        TUITION_PAY: `${studentsUrl}tuitions/{id}/pay/`,
        TUITION_RECEIPT: `${studentsUrl}tuitions/{id}/download-receipt/`,
        FINANCIAL_REPORT: `${studentsUrl}tuitions/financial-report/`,
        DOWNLOAD_FINANCIAL_REPORT: `${studentsUrl}tuitions/download-financial-report/`,
        ENROLLMENTS: `${studentsUrl}enrollments/`,
        ENROLLMENT_APPROVE: `${studentsUrl}enrollments/{id}/approve/`,
        ENROLLMENT_REJECT: `${studentsUrl}enrollments/{id}/reject/`,
        ENROLLMENT_DOCUMENTS: `${studentsUrl}enrollment-documents/`,
        ABSENCE_JUSTIFICATIONS: `${studentsUrl}absence-justifications/`,
        ABSENCE_JUSTIFICATION_APPROVE: `${studentsUrl}absence-justifications/{id}/approve/`,
        ABSENCE_JUSTIFICATION_REJECT: `${studentsUrl}absence-justifications/{id}/reject/`,
        DECLARATIONS: `${studentsUrl}declarations/`,
        DECLARATION_DOWNLOAD: `${studentsUrl}declarations/{id}/download/`,
        DECLARATION_VERIFY: `${studentsUrl}declarations/verify/{hash}/`,
        STUDENTS_NEEDING_ATTENTION: `${studentsUrl}students-needing-attention/`,
        EFFICIENCY_ANALYSIS: `${studentsUrl}efficiency-analysis/`,
        STUDENTS_IMPORT_CSV: `${studentsUrl}import-csv/`,
        STUDENTS_EXPORT: `${studentsUrl}export/`,

        // Student-specific report & PDF download routes
        STUDENT_ACADEMIC_REPORT: `${studentsUrl}{id}/academic-report/`,
        STUDENT_DOWNLOAD_ACADEMIC_REPORT: `${studentsUrl}{id}/download-academic-report/`,
        STUDENT_CARD: `${studentsUrl}{id}/student-card/`,
        MY_GRADES: `${studentsUrl}{id}/download-grades/`,
        MY_PRESENCE: `${studentsUrl}{id}/download-presence/`,

        // Additional SCHOOL app subpaths (avoiding duplication)
        SCHOOL_RECORDS: `${schoolUrl}schoolrecords/`,
        BOOKS: `${schoolUrl}books/`,
        EVENT_REGISTRATIONS: `${schoolUrl}event-registrations/`,
        ROOMS: `${schoolUrl}rooms/`,
        ROOM_RESERVATIONS: `${schoolUrl}room-reservations/`,
        MEETING_SLOTS: `${schoolUrl}meeting-slots/`,
        MEETING_SLOT_BOOK: `${schoolUrl}meeting-slots/{id}/book/`,
        MEETING_SLOT_CANCEL: `${schoolUrl}meeting-slots/{id}/cancel/`,
        TICKETS: `${schoolUrl}tickets/`,
        TICKET_REPLY: `${schoolUrl}tickets/{id}/reply/`,
        TICKET_STATUS: `${schoolUrl}tickets/{id}/update-status/`,
    }
}

// Frontend navigation routes
const createNavigation = () => {
    const apiPrefix = API_BASE
    const adminPrefix = `${apiPrefix}admin/`

    return {
        // Main pages
        DASHBOARD: `/dashboard`,
        LOGIN: `/`,
        FORGOT_PASSWORD: `/forgot-password`,
        RESET_PASSWORD: `/reset-password`,
        AUTH_LOGIN: `/auth/login`,
        AUTH_REFRESH: `/auth/refresh`,
        AUTH_LOGOUT: `/auth/logout`,
        PROFILE: `/profile`,
        USERS: `/users`,
        DIARY: `/diary`,
        PERFORMANCE: `/performance`,
        ACADEMIC_RECORD: `/academic-record`,
        WEEK_PLANNING: `/week-planning`,
        RESOURCES: `/resources`,
        ROOMS: `/rooms`,
        FINANCE: `/finance`,
        ENROLLMENTS: `/enrollments`,
        MEETINGS: `/meetings`,
        TICKETS: `/tickets`,
        AUDIT: `/audit`,
        AGENDA: `/agenda`,
        EVENTS: `/events`,
        INBOX: `/inbox`,
        LESSONS: `/lessons`,
        ABOUT: `/about`,

        // Admin pages (Django admin)
        ADMIN: `${adminPrefix}`,
        ADMIN_USERS: `${adminPrefix}users/user/`,
        ADMIN_STUDENTS_GRADE: `${adminPrefix}students/grade/`,
        ADMIN_STUDENTS_PRESENCE: `${adminPrefix}students/presence/`,
        ADMIN_STUDENTS_STUDENT: `${adminPrefix}students/student/`,
        ADMIN_STUDENTS: `${adminPrefix}students/student/`,
        ADMIN_SCHOOL_EVENT: `${adminPrefix}school/event/`,
        ADMIN_SCHOOL_GROUP: `${adminPrefix}school/group/`,
        ADMIN_SCHOOL_LESSON: `${adminPrefix}school/lesson/`,
        ADMIN_SCHOOL_WEEKLY_LESSON_PLAN: `${adminPrefix}school/weeklylessonplan/`,
        ADMIN_SCHOOL_PROFESSOR: `${adminPrefix}school/professor/`,
        ADMIN_AUTH_GROUP: `${adminPrefix}auth/group/`,
    }
}

// Export routes for application use
const ROUTES = createRoutes(API_BASE)
const ROUTES_INTERNAL = createRoutes(API_INTERNAL_BASE)
const NAVIGATION = createNavigation()

export { NAVIGATION, ROUTES, ROUTES_INTERNAL }
