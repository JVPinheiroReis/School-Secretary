import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@/config'
import api from '@/services/api'
import { createFakeLesson } from '@/testing/factories'
import { useLessons } from './useLesson'

vi.mock('@/services/api', () => ({
    default: {
        get: vi.fn(),
        post: vi.fn(),
        patch: vi.fn(),
        delete: vi.fn(),
    },
}))

describe('useLessons', () => {
    const originalUseMocks = process.env.NEXT_PUBLIC_USE_MOCKS

    beforeEach(() => {
        vi.clearAllMocks()
        delete process.env.NEXT_PUBLIC_USE_MOCKS
    })

    afterEach(() => {
        process.env.NEXT_PUBLIC_USE_MOCKS = originalUseMocks
    })

    it('fetches, creates, updates, and deletes lessons', async () => {
        const initial = [createFakeLesson({ id: 1, time: 1 })]
        const created = createFakeLesson({ id: 2, time: 2 })
        const updated = { ...created, time: 3 }

        vi.mocked(api.get).mockResolvedValueOnce({ data: initial })
        vi.mocked(api.post).mockResolvedValueOnce({ data: created })
        vi.mocked(api.patch).mockResolvedValueOnce({ data: updated })
        vi.mocked(api.delete).mockResolvedValueOnce({ data: {} })

        const { result } = renderHook(() => useLessons())
        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(result.current.data).toEqual(initial)

        await result.current.createLesson({
            group: 1,
            professor: 1,
            subject: 1,
            day: 1,
            time: 2,
        })
        await waitFor(() => expect(result.current.data).toHaveLength(2))

        await result.current.updateLesson(2, { time: 3 })
        await waitFor(() => expect(result.current.data[1].time).toBe(3))

        await result.current.deleteLesson(2)
        await waitFor(() => expect(result.current.data).toHaveLength(1))
        expect(api.delete).toHaveBeenCalledWith(`${ROUTES.LESSONS}2/`)
    })

    it('sets error when fetching fails with mock mode disabled', async () => {
        vi.mocked(api.get).mockRejectedValueOnce(new Error('fail'))

        const { result } = renderHook(() => useLessons())
        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.error).toBe('Não foi possível carregar as aulas.')
    })
})
