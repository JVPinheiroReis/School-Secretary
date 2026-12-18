import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import api from '@/services/api'
import { openPdfInline } from './download-file'

vi.mock('@/services/api', () => ({
    default: {
        get: vi.fn(),
    },
}))

vi.mock('sonner', () => ({
    toast: {
        info: vi.fn(),
        error: vi.fn(),
    },
}))

describe('openPdfInline', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.useFakeTimers()
        URL.createObjectURL = vi.fn(() => 'blob:mock-pdf-url')
        URL.revokeObjectURL = vi.fn()
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it('opens PDF blob in a new tab and defers revoking the object URL', async () => {
        vi.mocked(api.get).mockResolvedValueOnce({
            data: new Uint8Array([1, 2]),
        })
        const focusMock = vi.fn()
        const openSpy = vi
            .spyOn(window, 'open')
            .mockReturnValueOnce({ focus: focusMock } as unknown as Window)

        await openPdfInline('/students/1/download-grades/', 'boletim.pdf')

        expect(api.get).toHaveBeenCalledWith('/students/1/download-grades/', {
            responseType: 'blob',
        })
        expect(openSpy).toHaveBeenCalledWith('blob:mock-pdf-url', '_blank')
        expect(focusMock).toHaveBeenCalledTimes(1)
        expect(URL.revokeObjectURL).not.toHaveBeenCalled()

        vi.advanceTimersByTime(60_000)
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-pdf-url')
    })

    it('falls back to anchor download, shows info toast, and defers revocation when pop-up is blocked', async () => {
        vi.mocked(api.get).mockResolvedValueOnce({
            data: new Uint8Array([1, 2]),
        })
        vi.spyOn(window, 'open').mockReturnValueOnce(null)
        const clickSpy = vi
            .spyOn(HTMLAnchorElement.prototype, 'click')
            .mockImplementation(() => {})

        await openPdfInline('/students/1/download-grades/', 'boletim.pdf')

        expect(clickSpy).toHaveBeenCalledTimes(1)
        expect(toast.info).toHaveBeenCalledTimes(1)
        expect(URL.revokeObjectURL).not.toHaveBeenCalled()

        vi.advanceTimersByTime(60_000)
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-pdf-url')
    })

    it('shows error toast when PDF request fails', async () => {
        const consoleSpy = vi
            .spyOn(console, 'error')
            .mockImplementation(() => {})
        vi.mocked(api.get).mockRejectedValueOnce(new Error('500'))

        await openPdfInline('/students/1/download-grades/')

        expect(toast.error).toHaveBeenCalledWith(
            'Não foi possível abrir o PDF. Tente novamente mais tarde.',
        )
        consoleSpy.mockRestore()
    })
})
