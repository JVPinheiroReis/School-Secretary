import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { proxy } from './proxy'

describe('proxy', () => {
    const originalEnv = process.env.NODE_ENV

    beforeEach(() => {
        process.env.NODE_ENV = 'production'
    })

    afterEach(() => {
        process.env.NODE_ENV = originalEnv
    })

    it.each([
        '/dashboard',
        '/profile',
        '/users',
        '/inbox',
        '/agenda',
        '/events',
        '/lessons',
        '/groups',
        '/diary',
        '/performance',
        '/academic-record',
        '/week-planning',
        '/resources',
        '/rooms',
        '/finance',
        '/enrollments',
        '/meetings',
        '/tickets',
        '/audit',
    ])(
        'redirects unauthenticated requests to %s to login with "from" param',
        (path) => {
            const req = new NextRequest(`http://localhost:3000${path}`)
            const res = proxy(req)

            expect(res.status).toBe(307)
            const location = res.headers.get('location')
            expect(location).toBe(
                `http://localhost:3000/?from=${encodeURIComponent(path)}`,
            )
        },
    )

    it('allows authenticated requests to protected routes', () => {
        const req = new NextRequest('http://localhost:3000/dashboard', {
            headers: { cookie: 'access=valid-jwt-token' },
        })
        const res = proxy(req)

        expect(res.status).toBe(200)
        expect(res.headers.get('location')).toBeNull()
    })

    it('allows requests with only a refresh cookie so client can refresh token', () => {
        const req = new NextRequest('http://localhost:3000/dashboard', {
            headers: { cookie: 'refresh=valid-refresh-token' },
        })
        const res = proxy(req)

        expect(res.status).toBe(200)
        expect(res.headers.get('location')).toBeNull()
    })

    it('allows unauthenticated requests to public routes', () => {
        for (const path of ['/', '/about']) {
            const req = new NextRequest(`http://localhost:3000${path}`)
            const res = proxy(req)
            expect(res.status).toBe(200)
            expect(res.headers.get('location')).toBeNull()
        }
    })

    it('bypasses route protection in development mode', () => {
        process.env.NODE_ENV = 'development'
        const req = new NextRequest('http://localhost:3000/dashboard')
        const res = proxy(req)

        expect(res.status).toBe(200)
        expect(res.headers.get('location')).toBeNull()
    })
})
