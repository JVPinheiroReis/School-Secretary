import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@/config'
import api from '@/services/api'
import {
    createFakeAbsenceReportItem,
    createFakePresence,
} from '@/testing/factories'
import { useAbsenceReport, usePresences } from './usePresences'

vi.mock('@/services/api', () => ({
    default: {
        get: vi.fn(),
        post: vi.fn(),
        patch: vi.fn(),
        delete: vi.fn(),
    },
}))

describe('usePresences & useAbsenceReport', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('carrega, cria e atualiza registros de frequência', async () => {
        const presence = createFakePresence({ id: 1, presence: true })
        const created = createFakePresence({ id: 2, presence: false })
        const updated = { ...presence, presence: false }

        vi.mocked(api.get).mockResolvedValueOnce({ data: [presence] })
        vi.mocked(api.post).mockResolvedValueOnce({ data: created })
        vi.mocked(api.patch).mockResolvedValueOnce({ data: updated })

        const { result } = renderHook(() => usePresences())

        await waitFor(() => {
            expect(result.current.loading).toBe(false)
        })

        expect(api.get).toHaveBeenCalledWith(ROUTES.PRESENCES, {
            signal: expect.any(AbortSignal),
        })
        expect(result.current.data).toEqual([presence])

        await act(async () => {
            await result.current.createPresence({
                student: created.student,
                date: created.date,
                presence: false,
            })
        })
        expect(result.current.data).toHaveLength(2)

        await act(async () => {
            await result.current.updatePresence(1, { presence: false })
        })
        expect(result.current.data.find((p) => p.id === 1)?.presence).toBe(
            false,
        )
    })

    it('carrega o relatório de faltas excessivas corretamente', async () => {
        const item = createFakeAbsenceReportItem({
            student_id: 2,
            absence_rate: 40,
            needs_notification: true,
        })
        vi.mocked(api.get).mockResolvedValueOnce({ data: [item] })

        const { result } = renderHook(() => useAbsenceReport())

        await waitFor(() => {
            expect(result.current.loading).toBe(false)
        })

        expect(api.get).toHaveBeenCalledWith(ROUTES.PRESENCES_ABSENCE_REPORT)
        expect(result.current.data).toEqual([item])
    })

    it('expõe erro real quando o relatório de faltas falha', async () => {
        vi.mocked(api.get).mockRejectedValueOnce(new Error('Forbidden'))

        const { result } = renderHook(() => useAbsenceReport())

        await waitFor(() => {
            expect(result.current.loading).toBe(false)
        })

        expect(result.current.data).toEqual([])
        expect(result.current.error).toBe(
            'Não foi possível carregar o relatório de faltas.',
        )
    })
})
