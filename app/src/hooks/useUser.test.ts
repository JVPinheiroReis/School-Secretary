import { renderHook, waitFor } from '@testing-library/react'
import { getCookie } from 'cookies-next'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@/config'
import { UserProvider } from '@/contexts/UserContext'
import { MOCK_USER } from '@/mocks/schoolData'
import api from '@/services/api'
import { FakeUser } from '@/testing/factories'
import { useUser } from './useUser'

vi.mock('@/services/api')
vi.mock('cookies-next')

const wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(UserProvider, null, children)

describe('useUser', () => {
    const originalUseMocks = process.env.NEXT_PUBLIC_USE_MOCKS

    beforeEach(() => {
        vi.clearAllMocks()
        delete process.env.NEXT_PUBLIC_USE_MOCKS
        vi.mocked(getCookie).mockReturnValue('dummy-access-token')
        vi.mocked(api.get).mockResolvedValue({ data: FakeUser })
    })

    afterEach(() => {
        process.env.NEXT_PUBLIC_USE_MOCKS = originalUseMocks
    })

    it('should return initial loading state', () => {
        vi.mocked(api.get).mockReturnValue(new Promise(() => {}))
        const { result } = renderHook(() => useUser(), { wrapper })

        expect(result.current.loading).toBe(true)
        expect(result.current.data).toBeNull()
        expect(result.current.error).toBeNull()
    })

    it('should fetch user data successfully', async () => {
        const { result } = renderHook(() => useUser(), { wrapper })
        await waitFor(() => expect(result.current.data).toEqual(FakeUser))

        expect(result.current.data).toEqual(FakeUser)
        expect(result.current.error).toBeNull()
        expect(api.get).toHaveBeenCalledWith(ROUTES.USER_INFO)
    })

    it('should return MOCK_USER on API error when NEXT_PUBLIC_USE_MOCKS=true', async () => {
        process.env.NEXT_PUBLIC_USE_MOCKS = 'true'
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        const { result } = renderHook(() => useUser(), { wrapper })

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual(MOCK_USER)
        expect(result.current.error).toBeNull()
    })

    it('should return MOCK_USER on empty data when NEXT_PUBLIC_USE_MOCKS=true', async () => {
        process.env.NEXT_PUBLIC_USE_MOCKS = 'true'
        vi.mocked(api.get).mockResolvedValueOnce({ data: null })

        const { result } = renderHook(() => useUser(), { wrapper })

        await waitFor(() => expect(result.current.data).toEqual(MOCK_USER))

        expect(result.current.data).toEqual(MOCK_USER)
        expect(result.current.error).toBeNull()
    })

    it('should expose error on API failure when mock mode is disabled', async () => {
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        const { result } = renderHook(() => useUser(), { wrapper })

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toBeNull()
        expect(result.current.error).toBe(
            'Não foi possível carregar as informações do usuário.',
        )
    })

    it('should refetch user data when refetch is called', async () => {
        vi.mocked(api.get).mockResolvedValue({ data: FakeUser })
        const { result } = renderHook(() => useUser(), { wrapper })

        await waitFor(() => expect(result.current.data).toEqual(FakeUser))
        expect(result.current.data).toEqual(FakeUser)

        result.current.refetch()

        await waitFor(() => expect(result.current.data).toEqual(FakeUser))
        expect(result.current.data).toEqual(FakeUser)
    })
})
