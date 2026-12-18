import { renderHook, waitFor } from '@testing-library/react'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@/config'
import { MOCK_STUDENT } from '@/mocks/schoolData'
import api from '@/services/api'
import { createFakeStudent } from '@/testing/factories'
import { useStudent } from './useStudent'

vi.mock('@/services/api')

describe('useStudent', () => {
    const originalUseMocks = process.env.NEXT_PUBLIC_USE_MOCKS

    beforeEach(() => {
        vi.clearAllMocks()
        delete process.env.NEXT_PUBLIC_USE_MOCKS
    })

    afterAll(() => {
        process.env.NEXT_PUBLIC_USE_MOCKS = originalUseMocks
    })

    it('should return initial loading state', () => {
        const { result } = renderHook(() => useStudent())

        expect(result.current.loading).toBe(true)
        expect(result.current.data).toBeNull()
        expect(result.current.error).toBeNull()
    })

    it('should fetch student data successfully', async () => {
        const mockStudent = createFakeStudent()
        vi.mocked(api.get).mockResolvedValueOnce({ data: mockStudent })

        const { result } = renderHook(() => useStudent())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual(mockStudent)
        expect(result.current.error).toBeNull()
        expect(api.get).toHaveBeenCalledWith(ROUTES.STUDENTS, {
            signal: expect.any(AbortSignal),
        })
    })

    it('should return MOCK_STUDENT on API error when NEXT_PUBLIC_USE_MOCKS=true', async () => {
        process.env.NEXT_PUBLIC_USE_MOCKS = 'true'
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        const { result } = renderHook(() => useStudent())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual(MOCK_STUDENT)
        expect(result.current.error).toBeNull()
    })

    it('should return error message on API failure when mock mode is disabled', async () => {
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        const { result } = renderHook(() => useStudent())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toBeNull()
        expect(result.current.error).toBe(
            'Não foi possível carregar as informações do estudante.',
        )
    })

    it('should return MOCK_STUDENT on empty response when NEXT_PUBLIC_USE_MOCKS=true', async () => {
        process.env.NEXT_PUBLIC_USE_MOCKS = 'true'
        vi.mocked(api.get).mockResolvedValueOnce({ data: null })

        const { result } = renderHook(() => useStudent())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual(MOCK_STUDENT)
        expect(result.current.error).toBeNull()
    })

    it('should refetch student data when refetch is called', async () => {
        const mockStudent1 = createFakeStudent()
        const mockStudent2 = createFakeStudent()

        vi.mocked(api.get)
            .mockResolvedValueOnce({ data: mockStudent1 })
            .mockResolvedValueOnce({ data: mockStudent2 })

        const { result } = renderHook(() => useStudent())

        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(result.current.data).toEqual(mockStudent1)

        result.current.refetch()

        await waitFor(() => expect(result.current.data).toEqual(mockStudent2))
    })
})
