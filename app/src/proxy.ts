import { type NextRequest, NextResponse } from 'next/server'

const protectedRoutes = [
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
]
const loginRoute = '/'

export function proxy(request: NextRequest) {
    if (process.env.NODE_ENV === 'development') {
        return NextResponse.next()
    }

    const { pathname } = request.nextUrl

    const hasSessionCookie = Boolean(
        request.cookies.get('access')?.value ||
            request.cookies.get('refresh')?.value,
    )

    const isProtectedRoute = protectedRoutes.some((route) =>
        pathname.startsWith(route),
    )

    if (isProtectedRoute && !hasSessionCookie) {
        const loginUrl = new URL(loginRoute, request.url)
        loginUrl.searchParams.set('from', pathname)
        return NextResponse.redirect(loginUrl)
    }

    return NextResponse.next()
}

export const config = {
    matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
