import { renderHook, waitFor } from '@testing-library/react'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@/config'
import { MOCK_GROUPS } from '@/mocks/schoolData'
import api from '@/services/api'
import { createFakeGroup } from '@/testing/factories'
import { useGroups } from './useGroup'

vi.mock('@/services/api')

describe('useGroups', () => {
    const originalUseMocks = process.env.NEXT_PUBLIC_USE_MOCKS

    beforeEach(() => {
        vi.clearAllMocks()
        delete process.env.NEXT_PUBLIC_USE_MOCKS
    })

    afterAll(() => {
        process.env.NEXT_PUBLIC_USE_MOCKS = originalUseMocks
    })

    it('should return initial loading state and empty groups', () => {
        const { result } = renderHook(() => useGroups())

        expect(result.current.loading).toBe(true)
        expect(result.current.groups).toEqual([])
        expect(result.current.error).toBeNull()
    })

    it('should fetch group data successfully', async () => {
        const mockGroups = Array.from({ length: 3 }, () => createFakeGroup())
        vi.mocked(api.get).mockResolvedValueOnce({ data: mockGroups })

        const { result } = renderHook(() => useGroups())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.groups).toEqual(mockGroups)
        expect(result.current.error).toBeNull()
        expect(api.get).toHaveBeenCalledWith(ROUTES.GROUPS, {
            signal: expect.any(AbortSignal),
        })
    })

    it('should return mock groups on API error when NEXT_PUBLIC_USE_MOCKS=true', async () => {
        process.env.NEXT_PUBLIC_USE_MOCKS = 'true'
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        const { result } = renderHook(() => useGroups())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.groups).toEqual(MOCK_GROUPS)
        expect(result.current.error).toBeNull()
    })

    it('should return error message on API failure when mock mode is disabled', async () => {
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        const { result } = renderHook(() => useGroups())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.groups).toEqual([])
        expect(result.current.error).toBe(
            'Não foi possível carregar as turmas.',
        )
    })

    it('should return mock groups on empty response when NEXT_PUBLIC_USE_MOCKS=true', async () => {
        process.env.NEXT_PUBLIC_USE_MOCKS = 'true'
        vi.mocked(api.get).mockResolvedValueOnce({ data: [] })

        const { result } = renderHook(() => useGroups())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.groups).toEqual(MOCK_GROUPS)
        expect(result.current.error).toBeNull()
    })

    it('should refetch group data when refetchGroups is called', async () => {
        const mockGroups1 = Array.from({ length: 2 }, () => createFakeGroup())
        const mockGroups2 = Array.from({ length: 5 }, () => createFakeGroup())

        vi.mocked(api.get)
            .mockResolvedValueOnce({ data: mockGroups1 })
            .mockResolvedValueOnce({ data: mockGroups2 })

        const { result } = renderHook(() => useGroups())

        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(result.current.groups).toEqual(mockGroups1)

        result.current.refetchGroups()

        await waitFor(() => expect(result.current.groups).toEqual(mockGroups2))
    })
})
