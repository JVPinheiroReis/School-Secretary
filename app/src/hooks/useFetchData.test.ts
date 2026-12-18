import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/services/api'
import { useFetchData } from './useFetchData'

vi.mock('@/services/api', () => ({
    default: {
        get: vi.fn(),
    },
}))

describe('useFetchData', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('skips request when enabled is false', async () => {
        const { result } = renderHook(() =>
            useFetchData<string[]>({
                url: '/test',
                initialData: [],
                errorMessage: 'Erro',
                enabled: false,
            }),
        )

        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(api.get).not.toHaveBeenCalled()
        expect(result.current.data).toEqual([])
    })

    it('passes AbortSignal to api.get and aborts on unmount', async () => {
        let capturedSignal: AbortSignal | undefined
        vi.mocked(api.get).mockImplementationOnce(async (_url, config) => {
            capturedSignal = config?.signal as AbortSignal | undefined
            return { data: ['ok'] }
        })

        const { result, unmount } = renderHook(() =>
            useFetchData<string[]>({
                url: '/items',
                initialData: [],
                errorMessage: 'Erro',
            }),
        )

        await waitFor(() => expect(result.current.data).toEqual(['ok']))
        expect(capturedSignal).toBeInstanceOf(AbortSignal)
        expect(capturedSignal?.aborted).toBe(false)

        unmount()
        expect(capturedSignal?.aborted).toBe(true)
    })

    it('does not loop when caller passes an inline initialData array', async () => {
        vi.mocked(api.get).mockResolvedValue({ data: ['item-1'] })

        const { result, rerender } = renderHook(
            ({ url }) =>
                useFetchData<string[]>({
                    url,
                    initialData: [],
                    errorMessage: 'Erro',
                }),
            { initialProps: { url: '/stable' } },
        )

        await waitFor(() => expect(result.current.data).toEqual(['item-1']))
        rerender({ url: '/stable' })
        expect(api.get).toHaveBeenCalledTimes(1)
    })
})
