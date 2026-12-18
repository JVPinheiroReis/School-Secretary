'use client'

import { KeyRound, Lock, ShieldCheck, ShieldOff } from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ROUTES } from '@/config'
import api from '@/services/api'
import { type UserProps, UserRole } from '@/types/user'

const changePasswordSchema = z
    .object({
        currentPassword: z.string().min(1, 'Informe sua senha atual.'),
        newPassword: z
            .string()
            .min(8, 'A nova senha deve ter pelo menos 8 caracteres.'),
        confirmPassword: z.string(),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
        message: 'A confirmação da nova senha não confere.',
        path: ['confirmPassword'],
    })

interface TwoFactorSetupState {
    secret: string
    otpauth_uri: string
    qr_data_uri: string
}

export function SecuritySettingsCard({
    user,
    onUpdated,
}: {
    user: UserProps
    onUpdated?: () => void
}) {
    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [passwordError, setPasswordError] = useState<string | null>(null)
    const [savingPassword, setSavingPassword] = useState(false)

    // 2FA state (STAFF & SUPERUSER)
    const isAdmin =
        user.role === UserRole.STAFF || user.role === UserRole.SUPERUSER
    const [twoFactorEnabled, setTwoFactorEnabled] = useState(
        Boolean(user.two_factor_enabled),
    )
    const [setupData, setSetupData] = useState<TwoFactorSetupState | null>(null)
    const [totpCode, setTotpCode] = useState('')
    const [disablePassword, setDisablePassword] = useState('')
    const [busy2FA, setBusy2FA] = useState(false)

    const handleChangePassword = async (event: React.FormEvent) => {
        event.preventDefault()
        setPasswordError(null)
        const parsed = changePasswordSchema.safeParse({
            currentPassword,
            newPassword,
            confirmPassword,
        })
        if (!parsed.success) {
            setPasswordError(
                parsed.error.issues[0]?.message ?? 'Dados inválidos.',
            )
            return
        }

        setSavingPassword(true)
        try {
            await api.post(ROUTES.CHANGE_PASSWORD, {
                current_password: parsed.data.currentPassword,
                new_password: parsed.data.newPassword,
            })
            toast.success('Senha alterada com sucesso.')
            setCurrentPassword('')
            setNewPassword('')
            setConfirmPassword('')
        } catch {
            setPasswordError(
                'Senha atual incorreta ou a nova senha não atende aos critérios de segurança.',
            )
        } finally {
            setSavingPassword(false)
        }
    }

    const handleStart2FASetup = async () => {
        setBusy2FA(true)
        try {
            const response = await api.post<TwoFactorSetupState>(
                ROUTES.TWO_FACTOR_SETUP,
            )
            setSetupData(response.data)
            setTotpCode('')
        } catch {
            toast.error('Não foi possível iniciar a configuração do 2FA.')
        } finally {
            setBusy2FA(false)
        }
    }

    const handleVerify2FA = async () => {
        if (totpCode.trim().length < 6) {
            toast.error('Informe o código de 6 dígitos do autenticador.')
            return
        }
        setBusy2FA(true)
        try {
            await api.post(ROUTES.TWO_FACTOR_VERIFY, {
                code: totpCode.trim(),
            })
            setTwoFactorEnabled(true)
            setSetupData(null)
            setTotpCode('')
            toast.success('Autenticação em dois fatores ativada com sucesso.')
            onUpdated?.()
        } catch {
            toast.error('Código inválido. Confira o aplicativo autenticador.')
        } finally {
            setBusy2FA(false)
        }
    }

    const handleDisable2FA = async () => {
        if (!disablePassword) {
            toast.error('Informe sua senha atual para desativar o 2FA.')
            return
        }
        setBusy2FA(true)
        try {
            await api.post(ROUTES.TWO_FACTOR_DISABLE, {
                current_password: disablePassword,
            })
            setTwoFactorEnabled(false)
            setDisablePassword('')
            toast.success('Autenticação em dois fatores desativada.')
            onUpdated?.()
        } catch {
            toast.error('Senha atual incorreta. Não foi possível desativar.')
        } finally {
            setBusy2FA(false)
        }
    }

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Alteração de senha */}
            <Card variant="institutional">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Lock className="size-4" strokeWidth={1.75} />
                        <span>Alterar Senha</span>
                    </CardTitle>
                    <CardDescription>
                        Atualize periodicamente sua senha de acesso ao portal.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleChangePassword} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="sec-current-password">
                                Senha Atual
                            </Label>
                            <Input
                                id="sec-current-password"
                                type="password"
                                autoComplete="current-password"
                                value={currentPassword}
                                onChange={(e) =>
                                    setCurrentPassword(e.target.value)
                                }
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="sec-new-password">Nova Senha</Label>
                            <Input
                                id="sec-new-password"
                                type="password"
                                autoComplete="new-password"
                                placeholder="Mínimo 8 caracteres"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="sec-confirm-password">
                                Confirmar Nova Senha
                            </Label>
                            <Input
                                id="sec-confirm-password"
                                type="password"
                                autoComplete="new-password"
                                value={confirmPassword}
                                onChange={(e) =>
                                    setConfirmPassword(e.target.value)
                                }
                                required
                            />
                        </div>
                        {passwordError && (
                            <p className="text-xs text-destructive">
                                {passwordError}
                            </p>
                        )}
                        <Button
                            type="submit"
                            size="sm"
                            disabled={savingPassword}
                        >
                            {savingPassword
                                ? 'Atualizando...'
                                : 'Atualizar senha'}
                        </Button>
                    </form>
                </CardContent>
            </Card>

            {/* Autenticação em dois fatores (2FA) */}
            {isAdmin && (
                <Card variant="institutional">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <KeyRound className="size-4" strokeWidth={1.75} />
                            <span>Autenticação em Dois Fatores (2FA)</span>
                        </CardTitle>
                        <CardDescription>
                            Camada adicional de proteção via aplicativo
                            autenticador (TOTP) para contas administrativas.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between rounded-md border border-border/70 px-3.5 py-2.5 text-sm">
                            <span className="text-muted-foreground">
                                Status atual
                            </span>
                            <span
                                className={
                                    twoFactorEnabled
                                        ? 'inline-flex items-center gap-1.5 font-medium text-status-approved'
                                        : 'font-medium text-muted-foreground'
                                }
                            >
                                {twoFactorEnabled ? (
                                    <>
                                        <ShieldCheck className="size-4" />
                                        <span>Ativado</span>
                                    </>
                                ) : (
                                    'Desativado'
                                )}
                            </span>
                        </div>

                        {!twoFactorEnabled && !setupData && (
                            <Button
                                type="button"
                                size="sm"
                                onClick={() => void handleStart2FASetup()}
                                disabled={busy2FA}
                            >
                                {busy2FA ? 'Gerando...' : 'Configurar 2FA'}
                            </Button>
                        )}

                        {!twoFactorEnabled && setupData && (
                            <div className="space-y-4 rounded-md border border-border/70 p-4">
                                <p className="text-xs text-muted-foreground">
                                    Escaneie o QR Code abaixo no Google
                                    Authenticator, Authy ou Bitwarden, ou insira
                                    a chave manual:
                                </p>
                                <div className="flex flex-col items-center gap-3 sm:flex-row">
                                    <Image
                                        src={setupData.qr_data_uri}
                                        alt="QR Code de configuração 2FA"
                                        width={148}
                                        height={148}
                                        unoptimized
                                        className="rounded-md border bg-white p-1.5"
                                    />
                                    <div className="min-w-0 flex-1 space-y-2">
                                        <p className="text-xs font-medium text-muted-foreground">
                                            Chave manual (Base32)
                                        </p>
                                        <code className="block break-all rounded bg-muted px-2.5 py-1.5 font-mono text-xs">
                                            {setupData.secret}
                                        </code>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="totp-verify-code">
                                        Código de 6 dígitos
                                    </Label>
                                    <div className="flex gap-2">
                                        <Input
                                            id="totp-verify-code"
                                            inputMode="numeric"
                                            maxLength={6}
                                            placeholder="000000"
                                            value={totpCode}
                                            onChange={(e) =>
                                                setTotpCode(e.target.value)
                                            }
                                            className="max-w-40 font-mono tracking-widest tabular-nums"
                                        />
                                        <Button
                                            type="button"
                                            size="sm"
                                            onClick={() =>
                                                void handleVerify2FA()
                                            }
                                            disabled={busy2FA}
                                        >
                                            Ativar 2FA
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {twoFactorEnabled && (
                            <div className="space-y-3 border-t border-border/70 pt-3">
                                <Label htmlFor="disable-2fa-password">
                                    Confirmar senha atual para desativar
                                </Label>
                                <div className="flex flex-col gap-2 sm:flex-row">
                                    <Input
                                        id="disable-2fa-password"
                                        type="password"
                                        placeholder="Sua senha atual"
                                        value={disablePassword}
                                        onChange={(e) =>
                                            setDisablePassword(e.target.value)
                                        }
                                    />
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => void handleDisable2FA()}
                                        disabled={busy2FA}
                                    >
                                        <ShieldOff className="size-4" />
                                        <span>Desativar</span>
                                    </Button>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
