import axios from 'axios'
import { NAVIGATION } from '@/config'

export class AuthLoginError extends Error {
    twoFactorRequired: boolean

    constructor(message: string, twoFactorRequired = false) {
        super(message)
        this.name = 'AuthLoginError'
        this.twoFactorRequired = twoFactorRequired
    }
}

export async function login(
    email: string,
    password: string,
    totpCode?: string,
): Promise<void> {
    try {
        const payload: Record<string, string> = { email, password }
        if (totpCode?.trim()) {
            payload.totp_code = totpCode.trim()
        }

        await axios.post(NAVIGATION.AUTH_LOGIN, payload)

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('loginCompleted'))
        }

        if (typeof window !== 'undefined') {
            window.location.reload()
        }
    } catch (error: unknown) {
        if (
            axios.isAxiosError(error) &&
            error.response?.data &&
            typeof error.response.data === 'object'
        ) {
            const data = error.response.data as {
                error?: string
                two_factor_required?: boolean
            }
            if (data.two_factor_required) {
                throw new AuthLoginError(
                    'Informe o código de verificação em duas etapas (2FA) do seu aplicativo autenticador.',
                    true,
                )
            }
            if (data.error && totpCode) {
                throw new AuthLoginError(
                    'Código de verificação 2FA inválido. Tente novamente.',
                    true,
                )
            }
        }
        throw new AuthLoginError('Login falhou. Verifique email e senha.')
    }
}

export async function logout(): Promise<void> {
    try {
        await axios.post(NAVIGATION.AUTH_LOGOUT)

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('logoutCompleted'))
        }
    } catch (error) {
        console.error('Falha no logout:', error)
    }
}
