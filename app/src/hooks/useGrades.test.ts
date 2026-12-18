import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@/config'
import api from '@/services/api'
import { createFakeGrade } from '@/testing/factories'
import { useGrades } from './useGrades'

vi.mock('@/services/api', () => ({
    default: {
        get: vi.fn(),
        post: vi.fn(),
        patch: vi.fn(),
        delete: vi.fn(),
    },
}))

describe('useGrades', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('carrega notas da API real e permite criar, atualizar e excluir', async () => {
        const initialGrade = createFakeGrade(2026, { id: 10, value: 7.5 })
        const createdGrade = createFakeGrade(2026, { id: 11, value: 9.0 })
        const updatedGrade = { ...initialGrade, value: 8.5 }

        vi.mocked(api.get).mockResolvedValueOnce({ data: [initialGrade] })
        vi.mocked(api.post).mockResolvedValueOnce({ data: createdGrade })
        vi.mocked(api.patch).mockResolvedValueOnce({ data: updatedGrade })
        vi.mocked(api.delete).mockResolvedValueOnce({ data: null })

        const { result } = renderHook(() => useGrades())

        await waitFor(() => {
            expect(result.current.loading).toBe(false)
        })

        expect(api.get).toHaveBeenCalledWith(ROUTES.GRADES, {
            signal: expect.any(AbortSignal),
        })
        expect(result.current.data).toEqual([initialGrade])
        expect(result.current.error).toBeNull()

        await act(async () => {
            await result.current.createGrade({
                student: createdGrade.student,
                subject: createdGrade.subject,
                year: 2026,
                bimester: '4B',
                value: 9.0,
            })
        })
        expect(result.current.data).toHaveLength(2)

        await act(async () => {
            await result.current.updateGrade(10, { value: 8.5 })
        })
        expect(result.current.data.find((g) => g.id === 10)?.value).toBe(8.5)

        await act(async () => {
            await result.current.deleteGrade(10)
        })
        expect(result.current.data.find((g) => g.id === 10)).toBeUndefined()
    })

    it('expõe erro real quando a API falha fora do modo mock', async () => {
        vi.mocked(api.get).mockRejectedValueOnce(new Error('Network error'))

        const { result } = renderHook(() => useGrades())

        await waitFor(() => {
            expect(result.current.loading).toBe(false)
        })

        expect(result.current.data).toEqual([])
        expect(result.current.error).toBe('Não foi possível carregar as notas.')
    })

    it('não faz requisição quando enabled é false', async () => {
        const { result } = renderHook(() => useGrades(false))

        await waitFor(() => {
            expect(result.current.loading).toBe(false)
        })

        expect(api.get).not.toHaveBeenCalled()
        expect(result.current.data).toEqual([])
    })
})
