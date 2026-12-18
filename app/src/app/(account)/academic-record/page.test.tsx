import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useStudentAcademicReport } from '@/hooks/useAcademicReports'
import { useSuspensions, useWarnings } from '@/hooks/useOccurrences'
import { usePresences } from '@/hooks/usePresences'
import { useStudents } from '@/hooks/useStudents'
import { useUser } from '@/hooks/useUser'
import {
    createFakePresence,
    createFakeStudent,
    createFakeStudentAcademicReport,
    createFakeWarning,
} from '@/testing/factories'
import { UserRole } from '@/types/user'
import { openPdfInline } from '@/utils/download-file'
import AcademicRecordPage from './page'

vi.mock('next/navigation', () => ({
    useSearchParams: () => new URLSearchParams(''),
}))
vi.mock('@/hooks/useUser', () => ({ useUser: vi.fn() }))
vi.mock('@/hooks/useStudents', () => ({ useStudents: vi.fn() }))
vi.mock('@/hooks/useAcademicReports', () => ({
    useStudentAcademicReport: vi.fn(),
}))
vi.mock('@/hooks/usePresences', () => ({ usePresences: vi.fn() }))
vi.mock('@/hooks/useOccurrences', () => ({
    useWarnings: vi.fn(),
    useSuspensions: vi.fn(),
}))
vi.mock('@/utils/download-file', () => ({
    openPdfInline: vi.fn(),
}))
vi.mock('sonner', () => ({
    toast: { success: vi.fn(), error: vi.fn() },
}))

describe('AcademicRecordPage', () => {
    const mockCreateWarning = vi.fn()

    beforeEach(() => {
        vi.clearAllMocks()
        const student = createFakeStudent({
            id: 1,
            full_name: 'Mariana Costa',
            registration_number: '202601',
        })
        vi.mocked(useStudents).mockReturnValue({
            data: [student],
            loading: false,
            error: null,
            refetch: vi.fn(),
        })
        vi.mocked(useStudentAcademicReport).mockReturnValue({
            data: createFakeStudentAcademicReport({
                student_id: 1,
                student_name: 'Mariana Costa',
                registration_number: '202601',
            }),
            loading: false,
            error: null,
            refetch: vi.fn(),
        })
        vi.mocked(usePresences).mockReturnValue({
            data: [
                createFakePresence({
                    id: 1,
                    student: 1,
                    date: '2026-12-15',
                    presence: true,
                }),
            ],
            loading: false,
            error: null,
            refetch: vi.fn(),
            createPresence: vi.fn(),
            updatePresence: vi.fn(),
            deletePresence: vi.fn(),
        })
        vi.mocked(useWarnings).mockReturnValue({
            data: [
                createFakeWarning({
                    id: 1,
                    student: 1,
                    reason: 'Atraso recorrente',
                }),
            ],
            loading: false,
            error: null,
            refetch: vi.fn(),
            createWarning: mockCreateWarning,
            deleteWarning: vi.fn(),
        })
        vi.mocked(useSuspensions).mockReturnValue({
            data: [],
            loading: false,
            error: null,
            refetch: vi.fn(),
            createSuspension: vi.fn(),
            deleteSuspension: vi.fn(),
        })
    })

    it('exibe histórico unificado e botões de PDF para estudante sem seletor de aluno', () => {
        const studentProfile = createFakeStudent({
            id: 1,
            full_name: 'Mariana Costa',
        })
        vi.mocked(useUser).mockReturnValue({
            data: {
                id: 3,
                name: 'Mariana Costa',
                email: 'aluno@escola.edu.br',
                role: UserRole.STUDENT,
                is_staff: false,
                is_superuser: false,
                is_active: true,
                profile_details: studentProfile,
            },
            loading: false,
            error: null,
            refetch: vi.fn(),
        })

        render(<AcademicRecordPage />)

        expect(screen.getByText('Histórico Acadêmico')).toBeInTheDocument()
        expect(screen.getByText('Mariana Costa')).toBeInTheDocument()
        expect(screen.getByText('Matemática')).toBeInTheDocument()

        expect(screen.queryByLabelText(/Estudante/i)).not.toBeInTheDocument()

        fireEvent.click(screen.getByRole('button', { name: /Histórico PDF/i }))
        expect(openPdfInline).toHaveBeenCalledWith(
            expect.stringContaining('/students/1/download-academic-report/'),
            'historico-academico-1.pdf',
        )
    })

    it('exibe seletor de aluno para secretaria', () => {
        vi.mocked(useUser).mockReturnValue({
            data: {
                id: 1,
                name: 'Secretaria',
                email: 'staff@escola.edu.br',
                role: UserRole.STAFF,
                is_staff: true,
                is_superuser: false,
                is_active: true,
                profile_details: null,
            },
            loading: false,
            error: null,
            refetch: vi.fn(),
        })

        render(<AcademicRecordPage />)

        expect(screen.getByLabelText(/Estudante/i)).toBeInTheDocument()
        expect(
            screen.getByRole('tab', { name: /Ocorrências \(1\)/i }),
        ).toBeInTheDocument()
    })
})
