import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useUser } from '@/hooks/useUser'
import { FakeUser } from '@/testing/factories'
import { UserRole } from '@/types/user'
import DashboardPage from './page'

vi.mock('@/components/Header1', () => ({
    Header1: ({ text }: { text: string }) => <h1>{text}</h1>,
}))
vi.mock('@/components/Paragraph', () => ({
    Paragraph: ({ text }: { text: string }) => <p>{text}</p>,
}))
vi.mock('@/components/ButtonGridCard', () => ({
    ButtonGridCard: ({
        header,
        data,
        handleClick,
    }: {
        header: string
        data: Array<{ id?: string | number; title: string; url: string }>
        handleClick: (item: { title: string; url: string }) => void
    }) => (
        <div>
            <h2>{header}</h2>
            {data.map((item) => (
                <button
                    type="button"
                    key={item.id ?? item.title}
                    onClick={() => handleClick(item)}
                >
                    {item.title}
                </button>
            ))}
        </div>
    ),
}))
vi.mock('@/components/FullScreenLoading', () => ({
    FullScreenLoading: () => <div>Loading...</div>,
}))
vi.mock('@/components/FullScreenError', () => ({
    FullScreenError: ({ error }: { error: string }) => (
        <div>Error: {error}</div>
    ),
}))
vi.mock('@/components/school/DashboardInsights', () => ({
    DashboardSummaryBar: () => <div data-testid="dashboard-summary-bar" />,
    DashboardActivityFeed: () => <div data-testid="dashboard-activity-feed" />,
}))

vi.mock('@/hooks/useUser', () => ({
    useUser: vi.fn(),
}))
vi.mock('@/hooks/useAgenda', () => ({
    useAgenda: () => ({
        data: [],
        loading: false,
        error: null,
        refetch: vi.fn(),
    }),
}))
vi.mock('@/hooks/useEvent', () => ({
    useEvent: () => ({
        data: [],
        loading: false,
        error: null,
        refetch: vi.fn(),
    }),
}))
vi.mock('@/hooks/useNotification', () => ({
    useNotification: () => ({
        data: [],
        loading: false,
        error: null,
        refetch: vi.fn(),
        markAsRead: vi.fn(),
        markAllAsRead: vi.fn(),
    }),
}))
vi.mock('@/hooks/useResource', () => ({
    useResources: () => ({
        resources: [],
        loading: false,
        error: null,
        refetchResources: vi.fn(),
    }),
}))
vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('sonner', () => ({
    toast: {
        success: vi.fn(),
        error: vi.fn(),
    },
}))

describe('DashboardPage', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('deve renderizar FullScreenLoading quando estiver carregando', () => {
        vi.mocked(useUser).mockReturnValue({
            data: null,
            loading: true,
            error: null,
            refetch: vi.fn(),
        })
        render(<DashboardPage />)
        expect(screen.getByText('Loading...')).toBeInTheDocument()
    })

    it('deve renderizar FullScreenError quando houver um erro', () => {
        vi.mocked(useUser).mockReturnValue({
            data: null,
            loading: false,
            error: 'Test Error',
            refetch: vi.fn(),
        })
        render(<DashboardPage />)
        expect(screen.getByText('Error: Test Error')).toBeInTheDocument()
    })

    it('deve renderizar FullScreenError quando não houver informações do usuário', () => {
        vi.mocked(useUser).mockReturnValue({
            data: null,
            loading: false,
            error: null,
            refetch: vi.fn(),
        })
        render(<DashboardPage />)
        expect(
            screen.getByText('Error: Nenhuma informação encontrada.'),
        ).toBeInTheDocument()
    })

    it('deve renderizar saudação, resumo e ações específicas para aluno sem duplicar o card de perfil', () => {
        const mockUser = { ...FakeUser, role: UserRole.STUDENT }
        vi.mocked(useUser).mockReturnValue({
            data: mockUser,
            loading: false,
            error: null,
            refetch: vi.fn(),
        })

        render(<DashboardPage />)

        expect(screen.getByText('Dashboard')).toBeInTheDocument()
        expect(
            screen.getByText(
                `Bem-vindo(a), ${FakeUser.profile_details?.full_name}`,
            ),
        ).toBeInTheDocument()
        expect(screen.getByTestId('dashboard-summary-bar')).toBeInTheDocument()
        expect(
            screen.getByTestId('dashboard-activity-feed'),
        ).toBeInTheDocument()
        expect(screen.getByText('Ações do Estudante')).toBeInTheDocument()
        expect(
            screen.queryByText('Informações do Aluno'),
        ).not.toBeInTheDocument()
    })

    it('deve renderizar painel do professor sem cards de aluno', () => {
        const mockProfessorUser = {
            ...FakeUser,
            role: UserRole.PROFESSOR,
            profile_details: {
                id: 2,
                full_name: 'Test Professor',
                phone_number: '11987654321',
                photoUrl: 'https://example.com/professor.jpg',
                user: 2,
                cpf: '11144477735',
                birthday: '1985-05-05',
                subject: 1,
                created_at: '2023-01-01T00:00:00Z',
                email: 'professor@example.com',
                address: '01310100',
            },
        }
        vi.mocked(useUser).mockReturnValue({
            data: mockProfessorUser,
            loading: false,
            error: null,
            refetch: vi.fn(),
        })

        render(<DashboardPage />)

        expect(screen.getByText('Dashboard')).toBeInTheDocument()
        expect(
            screen.getByText(
                `Bem-vindo(a), ${mockProfessorUser.profile_details.full_name}`,
            ),
        ).toBeInTheDocument()
        expect(screen.getByText('Ações do Professor')).toBeInTheDocument()
        expect(screen.queryByText('Ações do Estudante')).not.toBeInTheDocument()
    })

    it('deve renderizar painel do responsável sem cards de aluno', () => {
        const mockGuardianUser = {
            ...FakeUser,
            role: UserRole.GUARDIAN,
            profile_details: {
                id: 3,
                full_name: 'Test Guardian',
                student: 1,
                phone_number: '11987654321',
                photoUrl: 'https://example.com/guardian.jpg',
                user: 3,
                cpf: '39053344705',
                birthday: '1980-01-01',
                created_at: '2023-01-01T00:00:00Z',
                email: 'guardian@example.com',
                address: '01310200',
            },
        }
        vi.mocked(useUser).mockReturnValue({
            data: mockGuardianUser,
            loading: false,
            error: null,
            refetch: vi.fn(),
        })

        render(<DashboardPage />)

        expect(screen.getByText('Dashboard')).toBeInTheDocument()
        expect(
            screen.getByText(
                `Bem-vindo(a), ${mockGuardianUser.profile_details.full_name}`,
            ),
        ).toBeInTheDocument()
        expect(screen.getByText('Ações do Responsável')).toBeInTheDocument()
        expect(screen.queryByText('Ações do Estudante')).not.toBeInTheDocument()
    })
})
