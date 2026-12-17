'use client'

import {
    BookOpenCheck,
    CalendarCheck2,
    FileSpreadsheet,
    Mail,
    Phone,
} from 'lucide-react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { FullScreenLoading } from '@/components/FullScreenLoading'
import { LoginForm, type LoginFormValues } from '@/components/LoginForm'
import { Badge } from '@/components/ui/badge'
import { NAVIGATION } from '@/config'
import { useUser } from '@/contexts/UserContext'
import { SCHOOL_INFO } from '@/lib/school'
import { AuthLoginError, login } from '@/services/auth'

const INSTITUTIONAL_PILLARS = [
    {
        icon: FileSpreadsheet,
        title: 'Boletim e Frequência',
        description:
            'Consulta rápida de notas bimestrais, médias e acompanhamento de presença.',
    },
    {
        icon: CalendarCheck2,
        title: 'Calendário e Horários',
        description:
            'Grade semanal de aulas, provas, eventos e planejamento pedagógico unificado.',
    },
    {
        icon: BookOpenCheck,
        title: 'Secretaria Digital',
        description:
            'Comunicados oficiais, documentos escolares e acesso controlado por perfil.',
    },
]

export default function LoginPage() {
    const router = useRouter()
    const { user, loading } = useUser()
    const [error, setError] = useState<string>('')
    const [requiresTwoFactor, setRequiresTwoFactor] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    useEffect(() => {
        if (!loading && user) {
            router.push(NAVIGATION.DASHBOARD)
        }
    }, [user, loading, router])

    if (loading) {
        return <FullScreenLoading />
    }

    if (user) {
        return null
    }

    const handleValidSubmit = async (values: LoginFormValues) => {
        setError('')
        setSubmitting(true)
        try {
            await login(values.email, values.password, values.totpCode)
        } catch (err) {
            if (err instanceof AuthLoginError && err.twoFactorRequired) {
                setRequiresTwoFactor(true)
            }
            setError((err as Error).message || 'Erro ao realizar login')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="grid min-h-screen w-full lg:grid-cols-2">
            {/* Painel Institucional Esquerdo */}
            <section className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex xl:p-14">
                <div
                    className="pointer-events-none absolute inset-0 opacity-[0.06]"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
                        backgroundSize: '36px 36px',
                    }}
                />

                <div className="relative z-10 flex items-center justify-between">
                    <div className="flex items-center gap-3.5">
                        <div className="flex size-12 items-center justify-center overflow-hidden rounded-md bg-white p-0.5 shadow-sm">
                            <Image
                                src={SCHOOL_INFO.logoPath}
                                alt={SCHOOL_INFO.name}
                                width={48}
                                height={48}
                                className="size-full scale-125 object-contain"
                            />
                        </div>
                        <div>
                            <p className="font-serif text-xl font-semibold tracking-tight text-sidebar-foreground">
                                {SCHOOL_INFO.name}
                            </p>
                            <p className="text-xs text-sidebar-foreground/75">
                                {SCHOOL_INFO.shortName}
                            </p>
                        </div>
                    </div>
                    <Badge className="border-sidebar-border bg-sidebar-accent text-sidebar-primary">
                        Ano Letivo {SCHOOL_INFO.academicYear}
                    </Badge>
                </div>

                <div className="relative z-10 my-auto max-w-lg space-y-8 py-12">
                    <div className="space-y-3">
                        <p className="text-xs font-semibold uppercase tracking-widest text-sidebar-primary">
                            Portal Acadêmico & Administrativo
                        </p>
                        <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight text-sidebar-foreground">
                            Gestão escolar integrada para estudantes, famílias e
                            docentes.
                        </h1>
                        <p className="text-sm leading-relaxed text-sidebar-foreground/80">
                            {SCHOOL_INFO.motto}
                        </p>
                    </div>

                    <div className="space-y-4">
                        {INSTITUTIONAL_PILLARS.map((pillar) => (
                            <div
                                key={pillar.title}
                                className="flex items-start gap-3.5 rounded-lg border border-sidebar-border/80 bg-sidebar-accent/35 p-3.5"
                            >
                                <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-sidebar-primary/15 text-sidebar-primary">
                                    <pillar.icon
                                        className="size-4"
                                        strokeWidth={1.75}
                                    />
                                </div>
                                <div className="space-y-0.5">
                                    <h2 className="text-sm font-semibold text-sidebar-foreground">
                                        {pillar.title}
                                    </h2>
                                    <p className="text-xs leading-relaxed text-sidebar-foreground/75">
                                        {pillar.description}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-sidebar-border pt-6 text-xs text-sidebar-foreground/70">
                    <span>{SCHOOL_INFO.serviceHours}</span>
                    <div className="flex items-center gap-4">
                        <span className="inline-flex items-center gap-1.5">
                            <Phone className="size-3.5" />
                            {SCHOOL_INFO.phone}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <Mail className="size-3.5" />
                            {SCHOOL_INFO.email}
                        </span>
                    </div>
                </div>
            </section>

            {/* Painel de Autenticação Direito */}
            <section className="flex flex-col items-center justify-center bg-background p-6 sm:p-10">
                <div className="w-full max-w-md space-y-6">
                    <div className="flex flex-col items-center gap-3 text-center lg:hidden">
                        <div className="flex size-12 items-center justify-center overflow-hidden rounded-md border border-border bg-white p-0.5 shadow-xs">
                            <Image
                                src={SCHOOL_INFO.logoPath}
                                alt={SCHOOL_INFO.name}
                                width={48}
                                height={48}
                                className="size-full scale-125 object-contain"
                            />
                        </div>
                        <div>
                            <h1 className="font-serif text-2xl font-semibold text-foreground">
                                {SCHOOL_INFO.name}
                            </h1>
                            <p className="text-xs text-muted-foreground">
                                {SCHOOL_INFO.shortName} · Ano Letivo{' '}
                                {SCHOOL_INFO.academicYear}
                            </p>
                        </div>
                    </div>

                    <LoginForm
                        className="w-full"
                        onValidSubmit={handleValidSubmit}
                        error={error}
                        loading={submitting}
                        requiresTwoFactor={requiresTwoFactor}
                    />

                    <p className="text-center text-xs leading-relaxed text-muted-foreground">
                        Problemas com seu acesso? Procure a{' '}
                        <span className="font-medium text-foreground">
                            {SCHOOL_INFO.shortName}
                        </span>{' '}
                        pelo e-mail {SCHOOL_INFO.email} ou telefone{' '}
                        {SCHOOL_INFO.phone}.
                    </p>
                </div>
            </section>
        </div>
    )
}
