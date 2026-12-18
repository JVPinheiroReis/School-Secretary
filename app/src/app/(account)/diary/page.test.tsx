import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useGrades } from '@/hooks/useGrades'
import { useGroups } from '@/hooks/useGroup'
import { usePresences } from '@/hooks/usePresences'
import { useStudents } from '@/hooks/useStudents'
import { useSubjects } from '@/hooks/useSubjects'
import { useUser } from '@/hooks/useUser'
import {
    createFakeGrade,
    createFakeGroup,
    createFakeStudent,
    createFakeSubject,
} from '@/testing/factories'
import { UserRole } from '@/types/user'
import DiaryPage from './page'

vi.mock('@/hooks/useUser', () => ({ useUser: vi.fn() }))
vi.mock('@/hooks/useGroup', () => ({ useGroups: vi.fn() }))
vi.mock('@/hooks/useSubjects', () => ({ useSubjects: vi.fn() }))
vi.mock('@/hooks/useStudents', () => ({ useStudents: vi.fn() }))
vi.mock('@/hooks/useGrades', () => ({ useGrades: vi.fn() }))
vi.mock('@/hooks/usePresences', () => ({ usePresences: vi.fn() }))
vi.mock('sonner', () => ({
    toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}))

describe('DiaryPage', () => {
    const mockCreateGrade = vi.fn()
    const mockUpdateGrade = vi.fn()
    const mockDeleteGrade = vi.fn()
    const mockCreatePresence = vi.fn()
    const mockUpdatePresence = vi.fn()

    beforeEach(() => {
        vi.clearAllMocks()
        const group = createFakeGroup({ id: 1, full_name: '9º Ano A' })
        const subject = createFakeSubject({ id: 1, full_name: 'Matemática' })
        const student1 = createFakeStudent({
            id: 10,
            group: 1,
            full_name: 'Mariana Costa',
            registration_number: '202601',
        })
        const student2 = createFakeStudent({
            id: 11,
            group: 1,
            full_name: 'Lucas Oliveira',
            registration_number: '202602',
        })
        const grade1 = createFakeGrade(new Date().getFullYear(), {
            id: 100,
            student: 10,
            subject: 1,
            bimester: '4B',
            value: 8.5,
        })

        vi.mocked(useGroups).mockReturnValue({
            groups: [group],
            loading: false,
            error: null,
        })
        vi.mocked(useSubjects).mockReturnValue({
            data: [subject],
            loading: false,
            error: null,
            refetch: vi.fn(),
        })
        vi.mocked(useStudents).mockReturnValue({
            data: [student1, student2],
            loading: false,
            error: null,
            refetch: vi.fn(),
        })
        vi.mocked(useGrades).mockReturnValue({
            data: [grade1],
            loading: false,
            error: null,
            refetch: vi.fn(),
            createGrade: mockCreateGrade,
            updateGrade: mockUpdateGrade,
            deleteGrade: mockDeleteGrade,
        })
        vi.mocked(usePresences).mockReturnValue({
            data: [],
            loading: false,
            error: null,
            refetch: vi.fn(),
            createPresence: mockCreatePresence,
            updatePresence: mockUpdatePresence,
            deletePresence: vi.fn(),
        })
    })

    it('bloqueia acesso para estudante e oferece link para o Histórico Acadêmico', () => {
        vi.mocked(useUser).mockReturnValue({
            data: {
                id: 3,
                name: 'Mariana',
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

        render(<DiaryPage />)

        expect(
            screen.getByText(/Módulo restrito a professores/i),
        ).toBeInTheDocument()
        expect(
            screen.getByRole('link', { name: /Ir para Histórico Acadêmico/i }),
        ).toHaveAttribute('href', '/academic-record')
    })

    it('permite ao professor lançar uma nota válida e rejeita nota acima de 10', async () => {
        vi.mocked(useUser).mockReturnValue({
            data: {
                id: 2,
                name: 'Prof. Carlos',
                email: 'prof@escola.edu.br',
                role: UserRole.PROFESSOR,
                is_staff: false,
                is_superuser: false,
                is_active: true,
                profile_details: null,
            },
            loading: false,
            error: null,
            refetch: vi.fn(),
        })
        mockCreateGrade.mockResolvedValueOnce({ id: 101 })

        render(<DiaryPage />)

        expect(screen.getByText('Mariana Costa')).toBeInTheDocument()
        expect(screen.getByText('8.5')).toBeInTheDocument()
        expect(screen.getByText('Lucas Oliveira')).toBeInTheDocument()

        // Open dialog for Lucas (no grade yet -> "Lançar")
        fireEvent.click(screen.getByRole('button', { name: /Lançar/i }))

        const input = screen.getByLabelText(/Nota \(0,0 a 10,0\)/i)
        fireEvent.change(input, { target: { value: '12' } })
        fireEvent.click(screen.getByRole('button', { name: /Salvar nota/i }))

        expect(
            await screen.findByText(/A nota máxima é 10,0/i),
        ).toBeInTheDocument()
        expect(mockCreateGrade).not.toHaveBeenCalled()

        fireEvent.change(input, { target: { value: '7.4' } })
        fireEvent.click(screen.getByRole('button', { name: /Salvar nota/i }))

        await waitFor(() => {
            expect(mockCreateGrade).toHaveBeenCalledWith({
                student: 11,
                subject: 1,
                year: new Date().getFullYear(),
                bimester: '4B',
                value: 7.4,
            })
        })
    })
})
