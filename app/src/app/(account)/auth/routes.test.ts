import axios from 'axios'
import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GET as healthcheckGET } from '@/app/healthcheck/route'
import { ROUTES_INTERNAL } from '@/config'
import { POST as loginPOST } from './login/route'
import { POST as logoutPOST } from './logout/route'
import { POST as refreshPOST } from './refresh/route'

vi.mock('axios')

describe('Next.js internal route handlers (real NextRequest/NextResponse cookies)', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('GET /healthcheck returns 200 OK', async () => {
        const res = await healthcheckGET()
        expect(res.status).toBe(200)
    })

    it('POST /auth/login sets real access and refresh cookies on NextResponse', async () => {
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
        expect(res.cookies.get('access')?.value).toBe('acc-tok')
        expect(res.cookies.get('access')?.maxAge).toBe(60 * 30)
        expect(res.cookies.get('refresh')?.value).toBe('ref-tok')
        expect(res.cookies.get('refresh')?.maxAge).toBe(60 * 60 * 24)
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

    it('POST /auth/refresh returns 401 and clears stale access cookie when refresh cookie is missing', async () => {
        const req = new NextRequest('http://localhost:3000/auth/refresh', {
            method: 'POST',
        })

        const res = await refreshPOST(req)
        expect(res.status).toBe(401)
        expect(res.cookies.get('access')?.value).toBe('')
        expect(axios.post).not.toHaveBeenCalled()
    })

    it('POST /auth/refresh reads real refresh cookie string and sends it to Django', async () => {
        vi.mocked(axios.post).mockResolvedValueOnce({
            data: { access: 'new-access' },
        })
        const req = new NextRequest('http://localhost:3000/auth/refresh', {
            method: 'POST',
            headers: { cookie: 'refresh=valid-refresh-jwt' },
        })

        const res = await refreshPOST(req)
        expect(res.status).toBe(200)
        expect(axios.post).toHaveBeenCalledWith(ROUTES_INTERNAL.REFRESH, {
            refresh: 'valid-refresh-jwt',
        })
        const body = await res.json()
        expect(body.access).toBe('new-access')
        expect(res.cookies.get('access')?.value).toBe('new-access')
        expect(res.cookies.get('access')?.maxAge).toBe(60 * 30)
    })

    it('POST /auth/logout clears access and refresh cookies', async () => {
        const res = await logoutPOST()
        expect(res.status).toBe(200)
        expect(res.cookies.get('access')?.value).toBe('')
        expect(res.cookies.get('refresh')?.value).toBe('')
    })
})
