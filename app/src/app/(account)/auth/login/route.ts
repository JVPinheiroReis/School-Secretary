import axios from 'axios'
import { type NextRequest, NextResponse } from 'next/server'
import { ROUTES_INTERNAL } from '@/config'

const DJANGO_LOGIN_URL = ROUTES_INTERNAL.LOGIN

export async function POST(req: NextRequest) {
    try {
        const { email, password, totp_code } = await req.json()

        const payload: Record<string, string> = { email, password }
        if (totp_code) {
            payload.totp_code = String(totp_code)
        }

        const response = await axios.post(DJANGO_LOGIN_URL, payload, {
            headers: {
                'Content-Type': 'application/json',
            },
        })

        const { access, refresh } = response.data

        const res = NextResponse.json(
            { message: 'Login bem-sucedido' },
            { status: 200 },
        )

        res.cookies.set('access', access, {
            path: '/',
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            maxAge: 60 * 30,
        })

        res.cookies.set('refresh', refresh, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            path: '/',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24,
        })

        return res
    } catch (error: unknown) {
        console.error('Erro na rota /auth/login:', error)
        // Type guard to handle axios error properties
        const status =
            error &&
            typeof error === 'object' &&
            'response' in error &&
            error.response &&
            typeof error.response === 'object' &&
            'status' in error.response
                ? (error.response as { status?: number }).status || 500
                : 500
        const responseData =
            error &&
            typeof error === 'object' &&
            'response' in error &&
            error.response &&
            typeof error.response === 'object' &&
            'data' in error.response &&
            error.response.data &&
            typeof error.response.data === 'object'
                ? (error.response.data as Record<string, unknown>)
                : null

        const twoFactorRequired = Boolean(responseData?.two_factor_required)
        const rawTotpError = responseData?.totp_code
        const totpMessage = Array.isArray(rawTotpError)
            ? String(rawTotpError[0])
            : typeof rawTotpError === 'string'
              ? rawTotpError
              : null

        const message =
            totpMessage ||
            (typeof responseData?.detail === 'string'
                ? responseData.detail
                : 'Erro interno do servidor.')

        return new NextResponse(
            JSON.stringify({
                error: message,
                ...(twoFactorRequired ? { two_factor_required: true } : {}),
            }),
            { status },
        )
    }
}
