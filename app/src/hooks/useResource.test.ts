import { renderHook, waitFor } from '@testing-library/react'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@/config'
import { MOCK_RESOURCE_LOANS, MOCK_RESOURCES } from '@/mocks/schoolData'
import api from '@/services/api'
import { createFakeResource, createFakeResourceLoan } from '@/testing/factories'
import { useResourceLoans, useResources } from './useResource'

vi.mock('@/services/api')

describe('useResources', () => {
    const originalUseMocks = process.env.NEXT_PUBLIC_USE_MOCKS

    beforeEach(() => {
        vi.clearAllMocks()
        delete process.env.NEXT_PUBLIC_USE_MOCKS
    })

    afterAll(() => {
        process.env.NEXT_PUBLIC_USE_MOCKS = originalUseMocks
    })

    it('should return initial loading state', () => {
        const { result } = renderHook(() => useResources())

        expect(result.current.loading).toBe(true)
        expect(result.current.error).toBeNull()
    })

    it('should fetch resources data successfully', async () => {
        const mockResources = [createFakeResource()]
        vi.mocked(api.get).mockResolvedValueOnce({ data: mockResources })

        const { result } = renderHook(() => useResources())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.resources).toEqual(mockResources)
        expect(result.current.error).toBeNull()
        expect(api.get).toHaveBeenCalledWith(ROUTES.RESOURCES, {
            signal: expect.any(AbortSignal),
        })
    })

    it('should return MOCK_RESOURCES on API error when NEXT_PUBLIC_USE_MOCKS=true', async () => {
        process.env.NEXT_PUBLIC_USE_MOCKS = 'true'
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        const { result } = renderHook(() => useResources())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.resources).toEqual(MOCK_RESOURCES)
        expect(result.current.error).toBeNull()
    })

    it('should return error message on API failure when mock mode is disabled', async () => {
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        const { result } = renderHook(() => useResources())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.resources).toEqual([])
        expect(result.current.error).toBe(
            'Não foi possível carregar os recursos.',
        )
    })

    it('should return MOCK_RESOURCES on empty data when NEXT_PUBLIC_USE_MOCKS=true', async () => {
        process.env.NEXT_PUBLIC_USE_MOCKS = 'true'
        vi.mocked(api.get).mockResolvedValueOnce({ data: [] })

        const { result } = renderHook(() => useResources())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.resources).toEqual(MOCK_RESOURCES)
        expect(result.current.error).toBeNull()
    })

    it('should refetch resources data when refetch is called', async () => {
        const mockResources1 = [createFakeResource()]
        const mockResources2 = [createFakeResource()]

        vi.mocked(api.get)
            .mockResolvedValueOnce({ data: mockResources1 })
            .mockResolvedValueOnce({ data: mockResources2 })

        const { result } = renderHook(() => useResources())

        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(result.current.resources).toEqual(mockResources1)

        result.current.refetchResources()

        await waitFor(() =>
            expect(result.current.resources).toEqual(mockResources2),
        )
    })
})

describe('useResourceLoans', () => {
    const originalUseMocks = process.env.NEXT_PUBLIC_USE_MOCKS

    beforeEach(() => {
        vi.clearAllMocks()
        delete process.env.NEXT_PUBLIC_USE_MOCKS
    })

    afterAll(() => {
        process.env.NEXT_PUBLIC_USE_MOCKS = originalUseMocks
    })

    it('should return initial loading state', () => {
        const { result } = renderHook(() => useResourceLoans())

        expect(result.current.loading).toBe(true)
        expect(result.current.error).toBeNull()
    })

    it('should fetch resource loans data successfully', async () => {
        const mockLoans = [createFakeResourceLoan()]
        vi.mocked(api.get).mockResolvedValueOnce({ data: mockLoans })

        const { result } = renderHook(() => useResourceLoans())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.resourceLoans).toEqual(mockLoans)
        expect(result.current.error).toBeNull()
        expect(api.get).toHaveBeenCalledWith(ROUTES.RESOURCE_LOANS, {
            signal: expect.any(AbortSignal),
        })
    })

    it('should return MOCK_RESOURCE_LOANS on API error when NEXT_PUBLIC_USE_MOCKS=true', async () => {
        process.env.NEXT_PUBLIC_USE_MOCKS = 'true'
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        const { result } = renderHook(() => useResourceLoans())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.resourceLoans).toEqual(MOCK_RESOURCE_LOANS)
        expect(result.current.error).toBeNull()
    })

    it('should return error message on API failure when mock mode is disabled', async () => {
        vi.mocked(api.get).mockRejectedValueOnce(new Error('API Error'))

        const { result } = renderHook(() => useResourceLoans())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.resourceLoans).toEqual([])
        expect(result.current.error).toBe(
            'Não foi possível carregar os empréstimos de recursos.',
        )
    })

    it('should return MOCK_RESOURCE_LOANS on empty data when NEXT_PUBLIC_USE_MOCKS=true', async () => {
        process.env.NEXT_PUBLIC_USE_MOCKS = 'true'
        vi.mocked(api.get).mockResolvedValueOnce({ data: [] })

        const { result } = renderHook(() => useResourceLoans())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.resourceLoans).toEqual(MOCK_RESOURCE_LOANS)
        expect(result.current.error).toBeNull()
    })

    it('should refetch resource loans data when refetch is called', async () => {
        const mockLoans1 = [createFakeResourceLoan()]
        const mockLoans2 = [createFakeResourceLoan()]

        vi.mocked(api.get)
            .mockResolvedValueOnce({ data: mockLoans1 })
            .mockResolvedValueOnce({ data: mockLoans2 })

        const { result } = renderHook(() => useResourceLoans())

        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(result.current.resourceLoans).toEqual(mockLoans1)

        result.current.refetchResourceLoans()

        await waitFor(() =>
            expect(result.current.resourceLoans).toEqual(mockLoans2),
        )
    })
})
