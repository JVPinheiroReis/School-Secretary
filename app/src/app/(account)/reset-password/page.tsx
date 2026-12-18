'use client'

import axios from 'axios'
import { ArrowLeft, CheckCircle2, Lock } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { z } from 'zod'
import { FullScreenLoading } from '@/components/FullScreenLoading'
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
import { NAVIGATION, ROUTES } from '@/config'
import { SCHOOL_INFO } from '@/lib/school'

const resetPasswordSchema = z
    .object({
        newPassword: z
            .string()
            .min(8, 'A nova senha deve ter pelo menos 8 caracteres.'),
        confirmPassword: z.string(),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
        message: 'As senhas informadas não conferem.',
        path: ['confirmPassword'],
    })

function ResetPasswordContent() {
    const searchParams = useSearchParams()
    const uid = searchParams.get('uid') ?? ''
    const token = searchParams.get('token') ?? ''

    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [done, setDone] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    const missingParams = !uid || !token

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault()
        setError(null)

        const parsed = resetPasswordSchema.safeParse({
            newPassword,
            confirmPassword,
        })
        if (!parsed.success) {
            setError(parsed.error.issues[0]?.message ?? 'Dados inválidos.')
            return
        }

        setSubmitting(true)
        try {
            await axios.post(ROUTES.PASSWORD_RESET_CONFIRM, {
                uid,
                token,
                new_password: parsed.data.newPassword,
            })
            setDone(true)
        } catch {
            setError(
                'Link de redefinição inválido, expirado ou senha não atende aos critérios de segurança.',
            )
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-background p-6">
            <div className="w-full max-w-md space-y-5">
                <div className="text-center">
                    <p className="font-serif text-xl font-semibold text-foreground">
                        {SCHOOL_INFO.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        {SCHOOL_INFO.shortName}
                    </p>
                </div>

                <Card variant="institutional" className="shadow-sm">
                    <CardHeader>
                        <CardTitle className="font-serif text-xl">
                            Redefinir Senha
                        </CardTitle>
                        <CardDescription>
                            Defina uma nova senha segura para acessar o portal
                            escolar.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {done ? (
                            <div className="space-y-4">
                                <div className="flex items-start gap-2.5 rounded-md border border-status-approved/30 bg-status-approved-bg px-3.5 py-3 text-sm text-status-approved">
                                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                                    <span>
                                        Senha redefinida com sucesso. Você já
                                        pode entrar com a nova senha.
                                    </span>
                                </div>
                                <Button asChild className="w-full">
                                    <Link href={NAVIGATION.LOGIN}>
                                        Ir para o login
                                    </Link>
                                </Button>
                            </div>
                        ) : missingParams ? (
                            <div className="space-y-4">
                                <p className="text-sm text-destructive">
                                    O link de redefinição está incompleto ou
                                    inválido. Solicite uma nova recuperação de
                                    senha.
                                </p>
                                <Button
                                    asChild
                                    variant="outline"
                                    className="w-full"
                                >
                                    <Link href={NAVIGATION.FORGOT_PASSWORD}>
                                        Solicitar novo link
                                    </Link>
                                </Button>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="new-password">
                                        Nova Senha
                                    </Label>
                                    <div className="relative">
                                        <Lock
                                            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                            strokeWidth={1.75}
                                        />
                                        <Input
                                            id="new-password"
                                            type="password"
                                            className="pl-9"
                                            placeholder="Mínimo 8 caracteres"
                                            value={newPassword}
                                            onChange={(e) =>
                                                setNewPassword(e.target.value)
                                            }
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="confirm-password">
                                        Confirmar Nova Senha
                                    </Label>
                                    <div className="relative">
                                        <Lock
                                            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                            strokeWidth={1.75}
                                        />
                                        <Input
                                            id="confirm-password"
                                            type="password"
                                            className="pl-9"
                                            placeholder="Repita a nova senha"
                                            value={confirmPassword}
                                            onChange={(e) =>
                                                setConfirmPassword(
                                                    e.target.value,
                                                )
                                            }
                                            required
                                        />
                                    </div>
                                </div>

                                {error && (
                                    <p className="text-xs text-destructive">
                                        {error}
                                    </p>
                                )}

                                <Button
                                    type="submit"
                                    className="w-full"
                                    disabled={submitting}
                                >
                                    {submitting
                                        ? 'Salvando...'
                                        : 'Salvar nova senha'}
                                </Button>

                                <Button
                                    asChild
                                    variant="ghost"
                                    className="w-full"
                                    size="sm"
                                >
                                    <Link href={NAVIGATION.LOGIN}>
                                        <ArrowLeft className="size-4" />
                                        <span>Voltar para o login</span>
                                    </Link>
                                </Button>
                            </form>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}

export default function ResetPasswordPage() {
    return (
        <Suspense fallback={<FullScreenLoading />}>
            <ResetPasswordContent />
        </Suspense>
    )
}
