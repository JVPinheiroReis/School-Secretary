import axios from 'axios'
import { type NextRequest, NextResponse } from 'next/server'
import { ROUTES_INTERNAL } from '@/config'

const DJANGO_REFRESH_URL = ROUTES_INTERNAL.REFRESH

export async function POST(req: NextRequest) {
    try {
        const refreshToken = req.cookies.get('refresh')?.value

        if (!refreshToken) {
            const res = NextResponse.json(
                { error: 'Refresh token not found.' },
                { status: 401 },
            )
            res.cookies.delete('access')
            return res
        }

        const response = await axios.post(DJANGO_REFRESH_URL, {
            refresh: refreshToken,
        })

        const { access } = response.data

        const res = NextResponse.json({ access }, { status: 200 })
        res.cookies.set('access', access, {
            path: '/',
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            maxAge: 60 * 30,
        })
        return res
    } catch (error: unknown) {
        console.error('Erro na rota /auth/refresh:', error)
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
        const message =
            error &&
            typeof error === 'object' &&
            'response' in error &&
            error.response &&
            typeof error.response === 'object' &&
            'data' in error.response &&
            error.response.data &&
            typeof error.response.data === 'object' &&
            'detail' in error.response.data
                ? (error.response.data as { detail?: string }).detail ||
                  'Erro interno do servidor.'
                : 'Erro interno do servidor.'
        const res = NextResponse.json({ error: message }, { status })
        if (status === 401 || status === 400) {
            res.cookies.delete('access')
            res.cookies.delete('refresh')
        }
        return res
    }
}
