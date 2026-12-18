import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
    useGroupPerformanceReport,
    useStudentsNeedingAttention,
} from '@/hooks/useAcademicReports'
import { useGroups } from '@/hooks/useGroup'
import { useAbsenceReport } from '@/hooks/usePresences'
import { useUser } from '@/hooks/useUser'
import {
    createFakeAbsenceReportItem,
    createFakeGroup,
    createFakeGroupPerformanceReport,
    createFakeStudentAttentionItem,
} from '@/testing/factories'
import { UserRole } from '@/types/user'
import PerformancePage from './page'

vi.mock('@/hooks/useUser', () => ({ useUser: vi.fn() }))
vi.mock('@/hooks/useGroup', () => ({ useGroups: vi.fn() }))
vi.mock('@/hooks/useAcademicReports', () => ({
    useGroupPerformanceReport: vi.fn(),
    useStudentsNeedingAttention: vi.fn(),
}))
vi.mock('@/hooks/usePresences', () => ({
    useAbsenceReport: vi.fn(),
}))

// Mock Recharts ResponsiveContainer for jsdom
vi.mock('recharts', async (importOriginal) => {
    const actual = await importOriginal<typeof import('recharts')>()
    return {
        ...actual,
        ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
            <div data-testid="recharts-container">{children}</div>
        ),
    }
})

describe('PerformancePage', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.mocked(useGroups).mockReturnValue({
            groups: [createFakeGroup({ id: 1, full_name: '9º Ano A' })],
            loading: false,
            error: null,
        })
        vi.mocked(useGroupPerformanceReport).mockReturnValue({
            data: createFakeGroupPerformanceReport(),
            loading: false,
            error: null,
            refetch: vi.fn(),
        })
        vi.mocked(useStudentsNeedingAttention).mockReturnValue({
            data: [
                createFakeStudentAttentionItem({
                    student_id: 2,
                    student_name: 'Lucas Oliveira',
                    reason: 'HIGH_ABSENCE_RATE',
                    details: 'Absence rate: 30.0%',
                    priority: 'HIGH',
                }),
            ],
            loading: false,
            error: null,
            refetch: vi.fn(),
        })
        vi.mocked(useAbsenceReport).mockReturnValue({
            data: [
                createFakeAbsenceReportItem({
                    student_id: 2,
                    student_name: 'Lucas Oliveira',
                    absence_rate: 30,
                    needs_notification: true,
                }),
            ],
            loading: false,
            error: null,
            refetch: vi.fn(),
        })
    })

    it('bloqueia acesso para estudantes', () => {
        vi.mocked(useUser).mockReturnValue({
            data: {
                id: 3,
                name: 'Aluno',
                email: 'aluno@escola.edu.br',
                role: UserRole.STUDENT,
                is_staff: false,
                is_superuser: false,
                is_active: true,
                profile_details: null,
            },
            loading: false,
            error: null,
            refetch: vi.fn(),
        })

        render(<PerformancePage />)
        expect(
            screen.getByText(/Painel restrito a professores/i),
        ).toBeInTheDocument()
    })

    it('renderiza indicadores, gráficos e panorama individual da turma para STAFF/PROFESSOR', () => {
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

        render(<PerformancePage />)

        expect(screen.getByText('Desempenho e Alertas')).toBeInTheDocument()
        expect(screen.getByText('Média por Disciplina')).toBeInTheDocument()
        expect(
            screen.getByText('Impacto da Presença nas Notas'),
        ).toBeInTheDocument()
        expect(screen.getByText('Mariana Costa')).toBeInTheDocument()
        expect(screen.getByText('Lucas Oliveira')).toBeInTheDocument()
        expect(screen.getAllByTestId('recharts-container')).toHaveLength(2)
    })
})
