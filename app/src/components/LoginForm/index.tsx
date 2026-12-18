'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react'
import Link from 'next/link'
import type React from 'react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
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
import { NAVIGATION } from '@/config'
import { cn } from '@/lib/utils'

const loginSchema = z.object({
    email: z.string().email('Informe um endereço de e-mail válido.'),
    password: z.string().min(1, 'Informe sua senha para continuar.'),
    totpCode: z.string().optional(),
})

export type LoginFormValues = z.infer<typeof loginSchema>

interface LoginFormProps
    extends Omit<React.ComponentProps<'form'>, 'onSubmit'> {
    error?: string
    loading?: boolean
    requiresTwoFactor?: boolean
    onSubmit?: (event: React.FormEvent<HTMLFormElement>) => void | Promise<void>
    onValidSubmit?: (values: LoginFormValues) => void | Promise<void>
}

export const LoginForm: React.FC<LoginFormProps> = ({
    className,
    error,
    loading = false,
    requiresTwoFactor = false,
    onSubmit,
    onValidSubmit,
    ...props
}) => {
    const [showPassword, setShowPassword] = useState(false)
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginFormValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: '',
            password: '',
        },
    })

    const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        if (onValidSubmit) {
            void handleSubmit(async (values) => {
                await onValidSubmit(values)
            })(event)
            return
        }
        if (onSubmit) {
            void onSubmit(event)
        }
    }

    const busy = loading || isSubmitting

    return (
        <form
            className={cn('flex flex-col gap-6', className)}
            onSubmit={handleFormSubmit}
            noValidate={Boolean(onValidSubmit)}
            {...props}
        >
            <Card variant="institutional" className="shadow-sm">
                <CardHeader>
                    <CardTitle className="font-serif text-2xl">
                        Acesso ao Portal
                    </CardTitle>
                    <CardDescription>
                        Insira seu e-mail institucional e senha para acessar a
                        secretaria escolar.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                    {error && (
                        <div
                            role="alert"
                            className="flex items-start gap-2.5 rounded-md border border-status-failed/30 bg-status-failed-bg px-3.5 py-2.5 text-sm text-status-failed"
                        >
                            <AlertCircle className="mt-0.5 size-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="grid gap-2">
                        <Label htmlFor="email">Email</Label>
                        <div className="relative">
                            <Mail
                                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                strokeWidth={1.75}
                            />
                            <Input
                                id="email"
                                type="email"
                                autoComplete="email"
                                placeholder="nome@colegioexemplo.edu.br"
                                className="pl-9"
                                aria-invalid={Boolean(errors.email)}
                                required
                                {...register('email')}
                            />
                        </div>
                        {errors.email && (
                            <p className="text-xs font-medium text-destructive">
                                {errors.email.message}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-2">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="password">Senha</Label>
                            <Link
                                href={NAVIGATION.FORGOT_PASSWORD}
                                className="text-xs font-medium text-primary hover:underline"
                            >
                                Esqueci minha senha
                            </Link>
                        </div>
                        <div className="relative">
                            <Lock
                                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                strokeWidth={1.75}
                            />
                            <Input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="current-password"
                                placeholder="Digite sua senha"
                                className="pr-10 pl-9"
                                aria-invalid={Boolean(errors.password)}
                                required
                                {...register('password')}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-sm p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                                aria-label={
                                    showPassword
                                        ? 'Ocultar senha'
                                        : 'Mostrar senha'
                                }
                            >
                                {showPassword ? (
                                    <EyeOff className="size-4" />
                                ) : (
                                    <Eye className="size-4" />
                                )}
                            </button>
                        </div>
                        {errors.password && (
                            <p className="text-xs font-medium text-destructive">
                                {errors.password.message}
                            </p>
                        )}
                    </div>

                    {requiresTwoFactor && (
                        <div className="grid gap-2">
                            <Label htmlFor="totpCode">
                                Código de Verificação (2FA)
                            </Label>
                            <div className="relative">
                                <KeyRound
                                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                    strokeWidth={1.75}
                                />
                                <Input
                                    id="totpCode"
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={6}
                                    autoComplete="one-time-code"
                                    placeholder="000000"
                                    className="pl-9 font-mono tracking-widest tabular-nums"
                                    {...register('totpCode')}
                                />
                            </div>
                        </div>
                    )}

                    <Button
                        type="submit"
                        className="w-full"
                        size="lg"
                        disabled={busy}
                    >
                        {busy ? 'Autenticando...' : 'Entrar no Portal'}
                    </Button>
                </CardContent>
            </Card>
        </form>
    )
}
