import { renderHook, waitFor } from '@testing-library/react'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@/config'
import api from '@/services/api'
import { createFakeGroup, createFakeLesson } from '@/testing/factories'
import type { DailyLessonsViewProps } from '@/types/group'
import { useGroupLessons } from './useGroupLesson'

vi.mock('@/services/api')

describe('useGroupLessons', () => {
    const originalUseMocks = process.env.NEXT_PUBLIC_USE_MOCKS

    const generateTestLessons = (): DailyLessonsViewProps[] => {
        return Array.from({ length: 5 }, (_, dayIndex) => ({
            day: dayIndex + 1,
            lessons: Array.from({ length: 6 }, (_, hourIndex) =>
                createFakeLesson({ time: hourIndex + 1 }),
            ),
        }))
    }

    beforeEach(() => {
        vi.clearAllMocks()
        delete process.env.NEXT_PUBLIC_USE_MOCKS
    })

    afterAll(() => {
        process.env.NEXT_PUBLIC_USE_MOCKS = originalUseMocks
    })

    it('should return initial loading state and empty data/groups', async () => {
        vi.mocked(api.get).mockResolvedValueOnce({ data: [] })

        const { result } = renderHook(() => useGroupLessons())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.loading).toBe(false)
        expect(result.current.data).toEqual([])
        expect(result.current.groups).toEqual([])
        expect(result.current.error).toBeNull()
        expect(api.get).toHaveBeenCalledWith(ROUTES.GROUPS)
    })

    it('should fetch groups successfully', async () => {
        const mockGroups = Array.from({ length: 3 }, () => createFakeGroup())
        vi.mocked(api.get).mockResolvedValueOnce({ data: mockGroups })

        const { result } = renderHook(() => useGroupLessons())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.groups).toEqual(mockGroups)
        expect(result.current.error).toBeNull()
        expect(api.get).toHaveBeenCalledWith(ROUTES.GROUPS)
    })

    it('should fetch lessons for a selected group successfully', async () => {
        const selectedGroupId = 1
        const mockGroups = Array.from({ length: 3 }, () => createFakeGroup())
        const mockLessons = generateTestLessons()

        vi.mocked(api.get)
            .mockResolvedValueOnce({ data: mockGroups })
            .mockResolvedValueOnce({ data: mockLessons })

        const { result } = renderHook(() => useGroupLessons(selectedGroupId))

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.groups).toEqual(mockGroups)
        expect(result.current.data).toEqual(mockLessons)
        expect(result.current.error).toBeNull()
        expect(api.get).toHaveBeenCalledWith(ROUTES.GROUPS)
        expect(api.get).toHaveBeenCalledWith(
            `${ROUTES.GROUPS}${selectedGroupId}/get-lessons/`,
        )
        expect(api.get).toHaveBeenCalledTimes(2)
    })

    it('should handle group fetch error when mock mode is disabled', async () => {
        vi.mocked(api.get).mockRejectedValueOnce(new Error('Group API Error'))

        const { result } = renderHook(() => useGroupLessons())

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.groups).toEqual([])
        expect(result.current.error).toBe(
            'Não foi possível carregar as turmas.',
        )
    })

    it('should handle lesson fetch error when mock mode is disabled', async () => {
        const selectedGroupId = 1
        const mockGroups = Array.from({ length: 3 }, () => createFakeGroup())

        vi.mocked(api.get)
            .mockResolvedValueOnce({ data: mockGroups })
            .mockRejectedValueOnce(new Error('Lesson API Error'))

        const { result } = renderHook(() => useGroupLessons(selectedGroupId))

        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual([])
        expect(result.current.error).toBe('Não foi possível carregar as aulas.')
    })

    it('should refetch lessons when refetchLessons is called', async () => {
        const selectedGroupId = 1
        const mockGroups = Array.from({ length: 3 }, () => createFakeGroup())
        const mockLessons1 = generateTestLessons()
        const mockLessons2 = generateTestLessons()

        vi.mocked(api.get)
            .mockResolvedValueOnce({ data: mockGroups })
            .mockResolvedValueOnce({ data: mockLessons1 })
            .mockResolvedValueOnce({ data: mockLessons2 })

        const { result } = renderHook(() => useGroupLessons(selectedGroupId))

        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(result.current.data).toEqual(mockLessons1)

        result.current.refetchLessons()

        await waitFor(() => expect(result.current.data).toEqual(mockLessons2))
    })

    it('should refetch groups when refetchGroups is called', async () => {
        const selectedGroupId = 1
        const mockGroups1 = Array.from({ length: 3 }, () => createFakeGroup())
        const mockGroups2 = Array.from({ length: 2 }, () => createFakeGroup())
        const mockLessons = generateTestLessons()

        vi.mocked(api.get)
            .mockResolvedValueOnce({ data: mockGroups1 })
            .mockResolvedValueOnce({ data: mockLessons })
            .mockResolvedValueOnce({ data: mockGroups2 })

        const { result } = renderHook(() => useGroupLessons(selectedGroupId))

        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(result.current.groups).toEqual(mockGroups1)

        result.current.refetchGroups()

        await waitFor(() => expect(result.current.groups).toEqual(mockGroups2))
    })
})
