'use client'

import axios from 'axios'
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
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
import { NAVIGATION, ROUTES } from '@/config'
import { SCHOOL_INFO } from '@/lib/school'

const emailSchema = z.string().email('Informe um e-mail institucional válido.')

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [sent, setSent] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault()
        setError(null)
        const parsed = emailSchema.safeParse(email.trim())
        if (!parsed.success) {
            setError(parsed.error.issues[0]?.message ?? 'E-mail inválido.')
            return
        }

        setSubmitting(true)
        try {
            await axios.post(ROUTES.PASSWORD_RESET, { email: parsed.data })
            setSent(true)
        } catch {
            setError(
                'Não foi possível processar a solicitação. Tente novamente em instantes.',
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
                            Recuperar Senha
                        </CardTitle>
                        <CardDescription>
                            Informe o e-mail da sua conta para receber as
                            instruções de redefinição de senha.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {sent ? (
                            <div className="space-y-4">
                                <div className="flex items-start gap-2.5 rounded-md border border-status-approved/30 bg-status-approved-bg px-3.5 py-3 text-sm text-status-approved">
                                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                                    <span>
                                        Se existir uma conta ativa com o e-mail
                                        informado, enviamos um link de
                                        redefinição de senha.
                                    </span>
                                </div>
                                <Button
                                    asChild
                                    variant="outline"
                                    className="w-full"
                                >
                                    <Link href={NAVIGATION.LOGIN}>
                                        <ArrowLeft className="size-4" />
                                        <span>Voltar para o login</span>
                                    </Link>
                                </Button>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="reset-email">
                                        E-mail Institucional
                                    </Label>
                                    <div className="relative">
                                        <Mail
                                            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                            strokeWidth={1.75}
                                        />
                                        <Input
                                            id="reset-email"
                                            type="email"
                                            placeholder="nome@colegioexemplo.edu.br"
                                            className="pl-9"
                                            value={email}
                                            onChange={(e) =>
                                                setEmail(e.target.value)
                                            }
                                            required
                                        />
                                    </div>
                                    {error && (
                                        <p className="text-xs text-destructive">
                                            {error}
                                        </p>
                                    )}
                                </div>

                                <Button
                                    type="submit"
                                    className="w-full"
                                    disabled={submitting}
                                >
                                    {submitting
                                        ? 'Enviando...'
                                        : 'Enviar link de recuperação'}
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
