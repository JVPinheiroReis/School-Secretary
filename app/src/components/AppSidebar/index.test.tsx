import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SidebarProvider } from '@/components/ui/sidebar'
import { ROUTES } from '@/config'
import { useUser } from '@/hooks/useUser'
import { SCHOOL_INFO } from '@/lib/school'
import { logout } from '@/services/auth'
import { UserRole } from '@/types/user'
import { AppSidebar } from './index'

vi.mock('@/hooks/useUser', () => ({
    useUser: vi.fn(),
}))

const mockPush = vi.fn()
vi.mock('next/navigation', () => ({
    useRouter: () => ({
        push: mockPush,
    }),
    usePathname: () => '/dashboard',
}))

vi.mock('@/services/auth', () => ({
    logout: vi.fn(),
}))

describe('AppSidebar', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('deve renderizar o sidebar com identidade institucional, itens de navegação e botão de sair para SUPERUSER', () => {
        ;(useUser as ReturnType<typeof vi.fn>).mockReturnValue({
            data: { name: 'Diretor Teste', role: UserRole.SUPERUSER },
            loading: false,
            error: null,
        })

        render(
            <SidebarProvider>
                <AppSidebar />
            </SidebarProvider>,
        )

        expect(screen.getByText(SCHOOL_INFO.name)).toBeInTheDocument()
        expect(
            screen.getByRole('link', { name: /Início/i }),
        ).toBeInTheDocument()
        expect(
            screen.getByRole('link', { name: /Notificações/i }),
        ).toBeInTheDocument()

        expect(screen.getByText('Acadêmico')).toBeInTheDocument()
        expect(screen.getByText('Escola')).toBeInTheDocument()

        expect(
            screen.getByRole('link', { name: /Atividades/i }),
        ).toBeInTheDocument()
        expect(
            screen.getByRole('link', { name: /Eventos/i }),
        ).toBeInTheDocument()
        expect(screen.getByRole('link', { name: /Aulas/i })).toBeInTheDocument()
        expect(
            screen.getByRole('link', { name: /Histórico Escolar/i }),
        ).toBeInTheDocument()
        expect(
            screen.getByRole('link', { name: /Diário de Classe/i }),
        ).toBeInTheDocument()
        expect(
            screen.getByRole('link', { name: /Desempenho e Alertas/i }),
        ).toBeInTheDocument()
        expect(screen.getByRole('link', { name: /Sobre/i })).toBeInTheDocument()
        expect(
            screen.getByRole('link', { name: /Painel administrativo/i }),
        ).toBeInTheDocument()

        expect(
            screen.getByRole('button', { name: /Sair/i }),
        ).toBeInTheDocument()
    })

    it('deve exibir o link de Aulas para usuários STAFF', () => {
        ;(useUser as ReturnType<typeof vi.fn>).mockReturnValue({
            data: { name: 'Secretaria Teste', role: UserRole.STAFF },
            loading: false,
            error: null,
        })

        render(
            <SidebarProvider>
                <AppSidebar />
            </SidebarProvider>,
        )

        expect(screen.getByRole('link', { name: /Aulas/i })).toBeInTheDocument()
    })

    it('deve ter os links de navegação com as URLs corretas para SUPERUSER', () => {
        ;(useUser as ReturnType<typeof vi.fn>).mockReturnValue({
            data: { name: 'Diretor Teste', role: UserRole.SUPERUSER },
            loading: false,
            error: null,
        })

        render(
            <SidebarProvider>
                <AppSidebar />
            </SidebarProvider>,
        )

        expect(screen.getByRole('link', { name: /Início/i })).toHaveAttribute(
            'href',
            '/dashboard',
        )

        expect(
            screen.getByRole('link', { name: /Atividades/i }),
        ).toHaveAttribute('href', '/agenda')

        const adminLink = screen.getByRole('link', {
            name: /Painel administrativo/i,
        })
        expect(adminLink).toHaveAttribute('href', `${ROUTES.ADMIN}`)
    })

    it('deve renderizar itens de navegação corretos para STUDENT (deve ter acesso a aulas mas não ao painel admin)', () => {
        ;(useUser as ReturnType<typeof vi.fn>).mockReturnValue({
            data: { name: 'Aluno Teste', role: UserRole.STUDENT },
            loading: false,
            error: null,
        })

        render(
            <SidebarProvider>
                <AppSidebar />
            </SidebarProvider>,
        )

        expect(
            screen.getByRole('link', { name: /Início/i }),
        ).toBeInTheDocument()
        expect(
            screen.getByRole('link', { name: /Notificações/i }),
        ).toBeInTheDocument()
        expect(screen.getByRole('link', { name: /Aulas/i })).toBeInTheDocument()
        expect(
            screen.getByRole('link', { name: /Histórico Escolar/i }),
        ).toBeInTheDocument()

        expect(
            screen.queryByRole('link', { name: /Diário de Classe/i }),
        ).not.toBeInTheDocument()
        expect(
            screen.queryByRole('link', { name: /Desempenho e Alertas/i }),
        ).not.toBeInTheDocument()
        expect(
            screen.queryByRole('link', { name: /Painel administrativo/i }),
        ).not.toBeInTheDocument()
    })

    it('deve chamar a função de logout e redirecionar para a página inicial ao clicar no botão "Sair"', async () => {
        ;(useUser as ReturnType<typeof vi.fn>).mockReturnValue({
            data: { name: 'Aluno Teste', role: UserRole.STUDENT },
            loading: false,
            error: null,
        })

        render(
            <SidebarProvider>
                <AppSidebar />
            </SidebarProvider>,
        )

        const logoutButton = screen.getByRole('button', { name: /Sair/i })

        fireEvent.click(logoutButton)

        expect(logout).toHaveBeenCalledTimes(1)

        await waitFor(() => {
            expect(mockPush).toHaveBeenCalledTimes(1)
            expect(mockPush).toHaveBeenCalledWith('/')
        })
    })
})
