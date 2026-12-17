import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.unmock('axios')
vi.mock('cookies-next', () => ({
    deleteCookie: vi.fn(),
    getCookie: vi.fn(),
    setCookie: vi.fn(),
}))

import axios from 'axios'
import { deleteCookie, getCookie, setCookie } from 'cookies-next'
import { NAVIGATION } from '@/config'
import api from './api'

describe('api axios interceptors', () => {
    const originalLocation = window.location

    beforeEach(() => {
        vi.clearAllMocks()
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: {
                ...originalLocation,
                pathname: '/dashboard',
                href: '/dashboard',
            },
        })
    })

    afterEach(() => {
        vi.restoreAllMocks()
        api.defaults.adapter = undefined
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: originalLocation,
        })
    })

    it('injects Authorization Bearer header when access cookie exists', async () => {
        vi.mocked(getCookie).mockReturnValue('token-123')
        let capturedAuth: string | undefined

        api.defaults.adapter = async (config) => {
            capturedAuth = config.headers?.Authorization?.toString()
            return {
                data: { ok: true },
                status: 200,
                statusText: 'OK',
                headers: {},
                config,
            }
        }

        const res = await api.get('/me')
        expect(res.data).toEqual({ ok: true })
        expect(capturedAuth).toBe('Bearer token-123')
    })

    it('refreshes token on 401 and retries original request', async () => {
        vi.mocked(getCookie)
            .mockReturnValueOnce('expired-token')
            .mockReturnValueOnce('new-access-token')
        const postSpy = vi
            .spyOn(axios, 'post')
            .mockResolvedValueOnce({ data: { access: 'new-access-token' } })

        let calls = 0
        api.defaults.adapter = async (config) => {
            calls += 1
            if (calls === 1) {
                return Promise.reject({
                    response: { status: 401 },
                    config,
                })
            }
            return {
                data: { ok: true, auth: config.headers?.Authorization },
                status: 200,
                statusText: 'OK',
                headers: {},
                config,
            }
        }

        const eventSpy = vi.fn()
        window.addEventListener('tokenRefreshed', eventSpy)

        const res = await api.get('/protected')

        expect(postSpy).toHaveBeenCalledWith(NAVIGATION.AUTH_REFRESH)
        expect(setCookie).toHaveBeenCalledWith('access', 'new-access-token', {
            path: '/',
            sameSite: 'lax',
        })
        expect(eventSpy).toHaveBeenCalledTimes(1)
        expect(res.data).toEqual({ ok: true, auth: 'Bearer new-access-token' })

        window.removeEventListener('tokenRefreshed', eventSpy)
    })

    it('clears stale access cookie, dispatches logoutCompleted, and redirects when refresh fails', async () => {
        const logoutSpy = vi.fn()
        window.addEventListener('logoutCompleted', logoutSpy)
        vi.spyOn(axios, 'post').mockRejectedValueOnce(
            new Error('Refresh failed'),
        )

        api.defaults.adapter = async (config) =>
            Promise.reject({
                response: { status: 401 },
                config,
            })

        await expect(api.get('/protected')).rejects.toThrow('Refresh failed')
        expect(deleteCookie).toHaveBeenCalledWith('access', { path: '/' })
        expect(logoutSpy).toHaveBeenCalledTimes(1)
        expect(window.location.href).toBe('/')
        window.removeEventListener('logoutCompleted', logoutSpy)
    })

    it('redirects to login on 403 Forbidden when not on login page', async () => {
        const consoleSpy = vi
            .spyOn(console, 'error')
            .mockImplementation(() => {})

        api.defaults.adapter = async (config) =>
            Promise.reject({
                response: { status: 403 },
                config,
            })

        await expect(api.get('/forbidden')).rejects.toBeDefined()
        expect(window.location.href).toBe('/')
        consoleSpy.mockRestore()
    })

    it('does not redirect loop when refresh fails while already on login page', async () => {
        const consoleSpy = vi
            .spyOn(console, 'error')
            .mockImplementation(() => {})
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: {
                ...originalLocation,
                pathname: '/',
                href: 'http://localhost:3000/',
            },
        })
        vi.spyOn(axios, 'post').mockRejectedValueOnce(new Error('401'))

        api.defaults.adapter = async (config) =>
            Promise.reject({
                response: { status: 401 },
                config,
            })

        await expect(api.get('/users/me/')).rejects.toThrow('401')
        expect(window.location.href).toBe('http://localhost:3000/')
        consoleSpy.mockRestore()
    })
})
