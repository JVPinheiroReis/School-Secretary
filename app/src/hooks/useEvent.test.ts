import { renderHook, waitFor } from '@testing-library/react'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@/config'
import { MOCK_EVENTS } from '@/mocks/schoolData'
import api from '@/services/api'
import { createFakeEvent } from '@/testing/factories'
import { useEvent } from './useEvent'

vi.mock('@/services/api')

describe('useEvent', () => {
    const originalUseMocks = process.env.NEXT_PUBLIC_USE_MOCKS

    beforeEach(() => {
        vi.clearAllMocks()
        delete process.env.NEXT_PUBLIC_USE_MOCKS
    })

    afterAll(() => {
        process.env.NEXT_PUBLIC_USE_MOCKS = originalUseMocks
    })

    it('should return initial loading state', () => {
        const { result } = renderHook(() => useEvent())

        expect(result.current.loading).toBe(true)
        expect(result.current.data).toEqual([])
        expect(result.current.error).toBeNull()
    })

    it('should fetch event data successfully', async () => {
        const mockEvents = Array.from({ length: 3 }, () => createFakeEvent())
        vi.mocked(api.get).mockResolvedValueOnce({ data: mockEvents })

        const { result } = renderHook(() => useEvent())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual(mockEvents)
        expect(result.current.error).toBeNull()
        expect(api.get).toHaveBeenCalledWith(ROUTES.EVENTS, {
            signal: expect.any(AbortSignal),
        })
    })

    it('should return mock events on API error when NEXT_PUBLIC_USE_MOCKS=true', async () => {
        process.env.NEXT_PUBLIC_USE_MOCKS = 'true'
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        const { result } = renderHook(() => useEvent())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual(MOCK_EVENTS)
        expect(result.current.error).toBeNull()
    })

    it('should return error message on API failure when mock mode is disabled', async () => {
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        const { result } = renderHook(() => useEvent())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual([])
        expect(result.current.error).toBe(
            'Não foi possível carregar os eventos.',
        )
    })

    it('should return mock events on empty response when NEXT_PUBLIC_USE_MOCKS=true', async () => {
        process.env.NEXT_PUBLIC_USE_MOCKS = 'true'
        vi.mocked(api.get).mockResolvedValueOnce({ data: [] })

        const { result } = renderHook(() => useEvent())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual(MOCK_EVENTS)
        expect(result.current.error).toBeNull()
    })

    it('should refetch event data when refetch is called', async () => {
        const mockEvents1 = Array.from({ length: 2 }, () => createFakeEvent())
        const mockEvents2 = Array.from({ length: 5 }, () => createFakeEvent())

        vi.mocked(api.get)
            .mockResolvedValueOnce({ data: mockEvents1 })
            .mockResolvedValueOnce({ data: mockEvents2 })

        const { result } = renderHook(() => useEvent())

        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(result.current.data).toEqual(mockEvents1)

        result.current.refetch()

        await waitFor(() => expect(result.current.data).toEqual(mockEvents2))
    })
})
