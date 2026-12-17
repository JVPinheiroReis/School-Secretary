import axios from 'axios'
import { deleteCookie, getCookie, setCookie } from 'cookies-next'
import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GET as healthcheckGET } from '@/app/healthcheck/route'
import { POST as loginPOST } from './login/route'
import { POST as logoutPOST } from './logout/route'
import { POST as refreshPOST } from './refresh/route'

vi.mock('axios')
vi.mock('cookies-next', () => ({
    setCookie: vi.fn(),
    getCookie: vi.fn(),
    deleteCookie: vi.fn(),
}))

describe('Next.js internal route handlers', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('GET /healthcheck returns 200 OK', async () => {
        const res = await healthcheckGET()
        expect(res.status).toBe(200)
    })

    it('POST /auth/login sets access and refresh cookies on success', async () => {
        vi.mocked(axios.post).mockResolvedValueOnce({
            data: { access: 'acc-tok', refresh: 'ref-tok' },
        })
        const req = new NextRequest('http://localhost:3000/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email: 'a@b.com', password: '123' }),
            headers: { 'Content-Type': 'application/json' },
        })

        const res = await loginPOST(req)
        expect(res.status).toBe(200)
        expect(setCookie).toHaveBeenCalledWith(
            'access',
            'acc-tok',
            expect.objectContaining({ path: '/', sameSite: 'lax' }),
        )
        expect(setCookie).toHaveBeenCalledWith(
            'refresh',
            'ref-tok',
            expect.objectContaining({ httpOnly: true, path: '/' }),
        )
    })

    it('POST /auth/login propagates error status and detail', async () => {
        const consoleSpy = vi
            .spyOn(console, 'error')
            .mockImplementation(() => {})
        vi.mocked(axios.post).mockRejectedValueOnce({
            response: {
                status: 401,
                data: { detail: 'No active account found' },
            },
        })
        const req = new NextRequest('http://localhost:3000/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email: 'a@b.com', password: 'wrong' }),
            headers: { 'Content-Type': 'application/json' },
        })

        const res = await loginPOST(req)
        expect(res.status).toBe(401)
        const body = await res.json()
        expect(body.error).toBe('No active account found')
        consoleSpy.mockRestore()
    })

    it('POST /auth/refresh returns 401 when refresh cookie is missing', async () => {
        vi.mocked(getCookie).mockResolvedValueOnce(undefined)
        const req = new NextRequest('http://localhost:3000/auth/refresh', {
            method: 'POST',
        })

        const res = await refreshPOST(req)
        expect(res.status).toBe(401)
    })

    it('POST /auth/refresh returns new access token when refresh cookie is valid', async () => {
        vi.mocked(getCookie).mockResolvedValueOnce('valid-refresh')
        vi.mocked(axios.post).mockResolvedValueOnce({
            data: { access: 'new-access' },
        })
        const req = new NextRequest('http://localhost:3000/auth/refresh', {
            method: 'POST',
        })

        const res = await refreshPOST(req)
        expect(res.status).toBe(200)
        const body = await res.json()
        expect(body.access).toBe('new-access')
    })

    it('POST /auth/logout clears access and refresh cookies', async () => {
        const req = new NextRequest('http://localhost:3000/auth/logout', {
            method: 'POST',
        })

        const res = await logoutPOST(req)
        expect(res.status).toBe(200)
        expect(deleteCookie).toHaveBeenCalledWith(
            'access',
            expect.objectContaining({ path: '/' }),
        )
        expect(deleteCookie).toHaveBeenCalledWith(
            'refresh',
            expect.objectContaining({ path: '/' }),
        )
    })
})
