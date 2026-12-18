import { renderHook, waitFor } from '@testing-library/react'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@/config'
import { MOCK_AGENDA } from '@/mocks/schoolData'
import api from '@/services/api'
import { createFakeAgendaItem } from '@/testing/factories'
import { useAgenda } from './useAgenda'

vi.mock('@/services/api')

describe('useAgenda', () => {
    const originalUseMocks = process.env.NEXT_PUBLIC_USE_MOCKS

    beforeEach(() => {
        vi.clearAllMocks()
        delete process.env.NEXT_PUBLIC_USE_MOCKS
    })

    afterAll(() => {
        process.env.NEXT_PUBLIC_USE_MOCKS = originalUseMocks
    })

    it('should return initial loading state', () => {
        const { result } = renderHook(() => useAgenda())

        expect(result.current.loading).toBe(true)
        expect(result.current.data).toEqual([])
        expect(result.current.error).toBeNull()
    })

    it('should fetch agenda data successfully', async () => {
        const mockAgenda = Array.from({ length: 3 }, () =>
            createFakeAgendaItem(),
        )
        vi.mocked(api.get).mockResolvedValueOnce({ data: mockAgenda })

        const { result } = renderHook(() => useAgenda())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual(mockAgenda)
        expect(result.current.error).toBeNull()
        expect(api.get).toHaveBeenCalledWith(ROUTES.AGENDA, {
            signal: expect.any(AbortSignal),
        })
    })

    it('should return realistic mock agenda on API error when NEXT_PUBLIC_USE_MOCKS=true', async () => {
        process.env.NEXT_PUBLIC_USE_MOCKS = 'true'
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        const { result } = renderHook(() => useAgenda())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual(MOCK_AGENDA)
        expect(result.current.error).toBeNull()
    })

    it('should return error message on API failure when mock mode is disabled', async () => {
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        const { result } = renderHook(() => useAgenda())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual([])
        expect(result.current.error).toBe('Não foi possível carregar a agenda.')
    })

    it('should return mock agenda on empty response only when NEXT_PUBLIC_USE_MOCKS=true', async () => {
        process.env.NEXT_PUBLIC_USE_MOCKS = 'true'
        vi.mocked(api.get).mockResolvedValueOnce({ data: [] })

        const { result } = renderHook(() => useAgenda())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual(MOCK_AGENDA)
        expect(result.current.error).toBeNull()
    })

    it('should keep empty array honestly when API returns empty and mock mode is disabled', async () => {
        vi.mocked(api.get).mockResolvedValueOnce({ data: [] })

        const { result } = renderHook(() => useAgenda())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual([])
        expect(result.current.error).toBeNull()
    })

    it('should refetch agenda data when refetch is called', async () => {
        const mockAgenda1 = Array.from({ length: 2 }, () =>
            createFakeAgendaItem(),
        )
        const mockAgenda2 = Array.from({ length: 5 }, () =>
            createFakeAgendaItem(),
        )

        vi.mocked(api.get)
            .mockResolvedValueOnce({ data: mockAgenda1 })
            .mockResolvedValueOnce({ data: mockAgenda2 })

        const { result } = renderHook(() => useAgenda())

        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(result.current.data).toEqual(mockAgenda1)

        result.current.refetch()

        await waitFor(() => expect(result.current.data).toEqual(mockAgenda2))
    })
})
