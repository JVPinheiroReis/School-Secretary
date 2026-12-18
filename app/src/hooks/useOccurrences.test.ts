import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@/config'
import api from '@/services/api'
import { createFakeSuspension, createFakeWarning } from '@/testing/factories'
import { useSuspensions, useWarnings } from './useOccurrences'

vi.mock('@/services/api', () => ({
    default: {
        get: vi.fn(),
        post: vi.fn(),
        delete: vi.fn(),
    },
}))

describe('useWarnings & useSuspensions', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('carrega, cria e remove advertências', async () => {
        const warning = createFakeWarning({ id: 1 })
        const newWarning = createFakeWarning({ id: 2, reason: 'Atraso' })

        vi.mocked(api.get).mockResolvedValueOnce({ data: [warning] })
        vi.mocked(api.post).mockResolvedValueOnce({ data: newWarning })
        vi.mocked(api.delete).mockResolvedValueOnce({ data: null })

        const { result } = renderHook(() => useWarnings())

        await waitFor(() => {
            expect(result.current.loading).toBe(false)
        })
        expect(api.get).toHaveBeenCalledWith(ROUTES.WARNINGS, {
            signal: expect.any(AbortSignal),
        })
        expect(result.current.data).toHaveLength(1)

        await act(async () => {
            await result.current.createWarning({
                student: newWarning.student,
                date: newWarning.date,
                reason: newWarning.reason,
            })
        })
        expect(result.current.data).toHaveLength(2)

        await act(async () => {
            await result.current.deleteWarning(2)
        })
        expect(result.current.data).toHaveLength(1)
    })

    it('carrega, cria e remove suspensões', async () => {
        const suspension = createFakeSuspension({ id: 5 })
        const created = createFakeSuspension({ id: 6 })

        vi.mocked(api.get).mockResolvedValueOnce({ data: [suspension] })
        vi.mocked(api.post).mockResolvedValueOnce({ data: created })
        vi.mocked(api.delete).mockResolvedValueOnce({ data: null })

        const { result } = renderHook(() => useSuspensions())

        await waitFor(() => {
            expect(result.current.loading).toBe(false)
        })
        expect(api.get).toHaveBeenCalledWith(ROUTES.SUSPENSIONS, {
            signal: expect.any(AbortSignal),
        })
        expect(result.current.data).toHaveLength(1)

        await act(async () => {
            await result.current.createSuspension({
                student: created.student,
                start_date: created.start_date,
                end_date: created.end_date,
                reason: created.reason,
            })
        })
        expect(result.current.data).toHaveLength(2)

        await act(async () => {
            await result.current.deleteSuspension(6)
        })
        expect(result.current.data).toHaveLength(1)
    })
})
