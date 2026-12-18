import { renderHook, waitFor } from '@testing-library/react'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@/config'
import { MOCK_PROFESSOR } from '@/mocks/schoolData'
import api from '@/services/api'
import { createFakeProfessor } from '@/testing/factories'
import { useProfessor } from './useProfessor'

vi.mock('@/services/api')

describe('useProfessor', () => {
    const originalUseMocks = process.env.NEXT_PUBLIC_USE_MOCKS

    beforeEach(() => {
        vi.clearAllMocks()
        delete process.env.NEXT_PUBLIC_USE_MOCKS
    })

    afterAll(() => {
        process.env.NEXT_PUBLIC_USE_MOCKS = originalUseMocks
    })

    it('should return initial loading state', () => {
        const { result } = renderHook(() => useProfessor())

        expect(result.current.loading).toBe(true)
        expect(result.current.data).toBeNull()
        expect(result.current.error).toBeNull()
    })

    it('should fetch professor data successfully', async () => {
        const mockProfessor = createFakeProfessor()
        vi.mocked(api.get).mockResolvedValueOnce({ data: mockProfessor })

        const { result } = renderHook(() => useProfessor())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual(mockProfessor)
        expect(result.current.error).toBeNull()
        expect(api.get).toHaveBeenCalledWith(ROUTES.PROFESSORS, {
            signal: expect.any(AbortSignal),
        })
    })

    it('should return MOCK_PROFESSOR on API error when NEXT_PUBLIC_USE_MOCKS=true', async () => {
        process.env.NEXT_PUBLIC_USE_MOCKS = 'true'
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        const { result } = renderHook(() => useProfessor())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual(MOCK_PROFESSOR)
        expect(result.current.error).toBeNull()
    })

    it('should return error message on API failure when mock mode is disabled', async () => {
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        const { result } = renderHook(() => useProfessor())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toBeNull()
        expect(result.current.error).toBe(
            'Não foi possível carregar as informações do professor.',
        )
    })

    it('should return MOCK_PROFESSOR on empty response when NEXT_PUBLIC_USE_MOCKS=true', async () => {
        process.env.NEXT_PUBLIC_USE_MOCKS = 'true'
        vi.mocked(api.get).mockResolvedValueOnce({ data: null })

        const { result } = renderHook(() => useProfessor())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual(MOCK_PROFESSOR)
        expect(result.current.error).toBeNull()
    })

    it('should refetch professor data when refetch is called', async () => {
        const mockProfessor1 = createFakeProfessor()
        const mockProfessor2 = createFakeProfessor()

        vi.mocked(api.get)
            .mockResolvedValueOnce({ data: mockProfessor1 })
            .mockResolvedValueOnce({ data: mockProfessor2 })

        const { result } = renderHook(() => useProfessor())

        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(result.current.data).toEqual(mockProfessor1)

        result.current.refetch()

        await waitFor(() => expect(result.current.data).toEqual(mockProfessor2))
    })
})
