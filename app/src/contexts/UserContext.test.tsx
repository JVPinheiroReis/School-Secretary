import { render, screen, waitFor } from '@testing-library/react'
import { getCookie } from 'cookies-next'
import type React from 'react'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { UserProvider, useUser } from '@/contexts/UserContext'
import { MOCK_USER } from '@/mocks/schoolData'
import api from '@/services/api'
import { FakeUser } from '@/testing/factories'

vi.mock('@/services/api')
vi.mock('cookies-next', () => ({
    getCookie: vi.fn(),
}))

const TestComponent: React.FC = () => {
    const { user, loading, error } = useUser()

    if (loading) return <div>Loading...</div>
    if (error) return <div>Error: {error}</div>

    return (
        <div>
            <span>User: {user?.name || 'No user'}</span>
            <span>Email: {user?.email || 'No email'}</span>
        </div>
    )
}

const Wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <UserProvider>{children}</UserProvider>
)

describe('UserContext', () => {
    const originalConsoleError = console.error
    const originalUseMocks = process.env.NEXT_PUBLIC_USE_MOCKS

    beforeEach(() => {
        console.error = vi.fn()
        vi.clearAllMocks()
        delete process.env.NEXT_PUBLIC_USE_MOCKS
    })

    afterAll(() => {
        console.error = originalConsoleError
        process.env.NEXT_PUBLIC_USE_MOCKS = originalUseMocks
    })

    it('should provide user data when API call succeeds', async () => {
        vi.mocked(api.get).mockResolvedValueOnce({ data: FakeUser })

        render(
            <Wrapper>
                <TestComponent />
            </Wrapper>,
        )

        expect(screen.getByText('Loading...')).toBeInTheDocument()

        await waitFor(() => {
            expect(
                screen.getByText(`User: ${FakeUser.name}`),
            ).toBeInTheDocument()
            expect(
                screen.getByText(`Email: ${FakeUser.email}`),
            ).toBeInTheDocument()
        })

        expect(api.get).toHaveBeenCalledWith('/api/users/me/')
    })

    it('should provide error when API call fails and mock mode is disabled', async () => {
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        render(
            <Wrapper>
                <TestComponent />
            </Wrapper>,
        )

        expect(screen.getByText('Loading...')).toBeInTheDocument()

        await waitFor(() => {
            expect(
                screen.getByText(
                    'Error: Não foi possível carregar as informações do usuário.',
                ),
            ).toBeInTheDocument()
        })
    })

    it('should fallback to MOCK_USER on API failure when NEXT_PUBLIC_USE_MOCKS=true', async () => {
        process.env.NEXT_PUBLIC_USE_MOCKS = 'true'
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        render(
            <Wrapper>
                <TestComponent />
            </Wrapper>,
        )

        await waitFor(() => {
            expect(
                screen.getByText(`User: ${MOCK_USER.name}`),
            ).toBeInTheDocument()
            expect(
                screen.getByText(`Email: ${MOCK_USER.email}`),
            ).toBeInTheDocument()
        })
    })

    it('should return cached user data on subsequent calls', async () => {
        vi.mocked(api.get).mockResolvedValueOnce({ data: FakeUser })

        render(
            <Wrapper>
                <TestComponent />
            </Wrapper>,
        )

        await waitFor(() => {
            expect(
                screen.getByText(`User: ${FakeUser.name}`),
            ).toBeInTheDocument()
        })

        expect(api.get).toHaveBeenCalledTimes(1)
    })

    it('should NOT call API in development mode when no access cookie exists', async () => {
        const originalEnv = process.env.NODE_ENV
        process.env.NODE_ENV = 'development'
        vi.mocked(getCookie).mockReturnValue(undefined)

        try {
            render(
                <Wrapper>
                    <TestComponent />
                </Wrapper>,
            )

            await waitFor(() => {
                expect(screen.getByText('User: No user')).toBeInTheDocument()
            })
            expect(api.get).not.toHaveBeenCalled()
        } finally {
            process.env.NODE_ENV = originalEnv
        }
    })
})
