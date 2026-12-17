import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useUser } from '@/hooks/useUser'
import { useUsers } from '@/hooks/useUsers'
import { createFakeUser } from '@/testing/factories'
import { UserRole } from '@/types/user'
import UsersPage from './page'

vi.mock('@/hooks/useUser', () => ({ useUser: vi.fn() }))
vi.mock('@/hooks/useUsers', () => ({ useUsers: vi.fn() }))
vi.mock('sonner', () => ({
    toast: { success: vi.fn(), error: vi.fn() },
}))

describe('UsersPage', () => {
    const mockCreateUser = vi.fn()

    beforeEach(() => {
        vi.clearAllMocks()
        vi.mocked(useUsers).mockReturnValue({
            data: [
                createFakeUser({
                    id: 1,
                    name: 'Ana Secretaria',
                    email: 'sec@escola.edu.br',
                    role: UserRole.STAFF,
                    is_active: true,
                }),
                createFakeUser({
                    id: 2,
                    name: 'Mariana Aluna',
                    email: 'mariana@escola.edu.br',
                    role: UserRole.STUDENT,
                    is_active: true,
                }),
            ],
            loading: false,
            error: null,
            refetch: vi.fn(),
            createUser: mockCreateUser,
            updateUser: vi.fn(),
            deleteUser: vi.fn(),
        })
    })

    it('bloqueia acesso para estudante', () => {
        vi.mocked(useUser).mockReturnValue({
            data: createFakeUser({ role: UserRole.STUDENT }),
            loading: false,
            error: null,
            refetch: vi.fn(),
        })

        render(<UsersPage />)
        expect(
            screen.getByText(/Módulo restrito à secretaria/i),
        ).toBeInTheDocument()
    })

    it('lista usuários e permite criar nova conta para STAFF', async () => {
        vi.mocked(useUser).mockReturnValue({
            data: createFakeUser({ id: 1, role: UserRole.STAFF }),
            loading: false,
            error: null,
            refetch: vi.fn(),
        })
        mockCreateUser.mockResolvedValueOnce({ id: 3 })

        render(<UsersPage />)
        expect(screen.getByText('Ana Secretaria')).toBeInTheDocument()
        expect(screen.getByText('Mariana Aluna')).toBeInTheDocument()

        fireEvent.click(screen.getByRole('button', { name: /Novo Usuário/i }))
        fireEvent.change(screen.getByLabelText(/Nome Completo/i), {
            target: { value: 'João Novo' },
        })
        fireEvent.change(screen.getByLabelText(/E-mail/i), {
            target: { value: 'joao@escola.edu.br' },
        })
        fireEvent.change(screen.getByLabelText(/Senha Inicial/i), {
            target: { value: 'senha1234' },
        })
        fireEvent.click(screen.getByRole('button', { name: /^Salvar$/i }))

        await waitFor(() => {
            expect(mockCreateUser).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: 'João Novo',
                    email: 'joao@escola.edu.br',
                    password: 'senha1234',
                }),
            )
        })
    })
})
