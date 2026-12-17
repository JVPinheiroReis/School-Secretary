import { NextResponse } from 'next/server'

export async function POST() {
    const res = NextResponse.json(
        { message: 'Logout bem-sucedido' },
        { status: 200 },
    )

    res.cookies.delete('access')
    res.cookies.delete('refresh')

    return res
}
