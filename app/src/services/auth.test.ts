import axios from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NAVIGATION } from '@/config'
import { login, logout } from './auth'

vi.mock('axios')

describe('auth service', () => {
    const reloadMock = vi.fn()
    const originalLocation = window.location

    beforeEach(() => {
        vi.clearAllMocks()
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: { ...originalLocation, reload: reloadMock },
        })
    })

    afterEach(() => {
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: originalLocation,
        })
    })

    it('login posts credentials, dispatches loginCompleted event, and reloads', async () => {
        vi.mocked(axios.post).mockResolvedValueOnce({ data: {} })
        const eventSpy = vi.fn()
        window.addEventListener('loginCompleted', eventSpy)

        await login('user@example.com', 'secret')

        expect(axios.post).toHaveBeenCalledWith(NAVIGATION.AUTH_LOGIN, {
            email: 'user@example.com',
            password: 'secret',
        })
        expect(eventSpy).toHaveBeenCalledTimes(1)
        expect(reloadMock).toHaveBeenCalledTimes(1)

        window.removeEventListener('loginCompleted', eventSpy)
    })

    it('login throws friendly error message when request fails', async () => {
        vi.mocked(axios.post).mockRejectedValueOnce(new Error('401'))

        await expect(login('bad@example.com', 'wrong')).rejects.toThrow(
            'Login falhou. Verifique email e senha.',
        )
        expect(reloadMock).not.toHaveBeenCalled()
    })

    it('logout posts to logout endpoint and dispatches logoutCompleted event', async () => {
        vi.mocked(axios.post).mockResolvedValueOnce({ data: {} })
        const eventSpy = vi.fn()
        window.addEventListener('logoutCompleted', eventSpy)

        await logout()

        expect(axios.post).toHaveBeenCalledWith(NAVIGATION.AUTH_LOGOUT)
        expect(eventSpy).toHaveBeenCalledTimes(1)

        window.removeEventListener('logoutCompleted', eventSpy)
    })

    it('logout logs error instead of throwing on failure', async () => {
        const consoleSpy = vi
            .spyOn(console, 'error')
            .mockImplementation(() => {})
        vi.mocked(axios.post).mockRejectedValueOnce(new Error('Network error'))

        await expect(logout()).resolves.toBeUndefined()
        expect(consoleSpy).toHaveBeenCalled()
        consoleSpy.mockRestore()
    })
})
