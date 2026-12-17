import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@/config'
import api from '@/services/api'
import { createFakeWeeklyLessonPlan } from '@/testing/factories'
import { useWeeklyLessonPlans } from './useWeeklyLessonPlan'

vi.mock('@/services/api', () => ({
    default: {
        get: vi.fn(),
        post: vi.fn(),
        patch: vi.fn(),
        delete: vi.fn(),
    },
}))

describe('useWeeklyLessonPlans', () => {
    const originalUseMocks = process.env.NEXT_PUBLIC_USE_MOCKS

    beforeEach(() => {
        vi.clearAllMocks()
        delete process.env.NEXT_PUBLIC_USE_MOCKS
    })

    afterEach(() => {
        process.env.NEXT_PUBLIC_USE_MOCKS = originalUseMocks
    })

    it('fetches, creates, updates, and deletes weekly lesson plans', async () => {
        const initial = [createFakeWeeklyLessonPlan({ id: 1 })]
        const created = createFakeWeeklyLessonPlan({
            id: 2,
            planning_content: 'Novo',
        })
        const updated = { ...created, planning_content: 'Atualizado' }

        vi.mocked(api.get).mockResolvedValueOnce({ data: initial })
        vi.mocked(api.post).mockResolvedValueOnce({ data: created })
        vi.mocked(api.patch).mockResolvedValueOnce({ data: updated })
        vi.mocked(api.delete).mockResolvedValueOnce({ data: {} })

        const { result } = renderHook(() => useWeeklyLessonPlans())
        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(result.current.data).toEqual(initial)

        await result.current.createWeeklyLessonPlan({
            lesson: 1,
            professor: 1,
            week_start_date: '2026-03-01',
            planning_content: 'Novo',
        })
        await waitFor(() => expect(result.current.data).toHaveLength(2))

        await result.current.updateWeeklyLessonPlan(2, {
            planning_content: 'Atualizado',
        })
        await waitFor(() =>
            expect(result.current.data[1].planning_content).toBe('Atualizado'),
        )

        await result.current.deleteWeeklyLessonPlan(2)
        await waitFor(() => expect(result.current.data).toHaveLength(1))
        expect(api.delete).toHaveBeenCalledWith(`${ROUTES.WEEKLY_PLANS}2/`)
    })

    it('sets error when fetching fails with mock mode disabled', async () => {
        vi.mocked(api.get).mockRejectedValueOnce(new Error('fail'))

        const { result } = renderHook(() => useWeeklyLessonPlans())
        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.error).toBe(
            'Não foi possível carregar os planejamentos semanais.',
        )
    })
})
