'use client'

import { ExternalLink, IdCard, Printer } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ROUTES } from '@/config'
import { getUserInitials, SCHOOL_INFO } from '@/lib/school'
import api from '@/services/api'

interface StudentCardPayload {
    student_id: number
    full_name: string
    registration_number: string
    group: string | null
    academic_year: number
    valid_until: string
    verification_hash: string
    verify_url: string
    qr_data_uri: string
}

export function DigitalStudentCard({ studentId }: { studentId: number }) {
    const [card, setCard] = useState<StudentCardPayload | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        let mounted = true
        setLoading(true)
        const url = ROUTES.STUDENT_CARD.replace('{id}', String(studentId))
        void api
            .get<StudentCardPayload>(url)
            .then((res) => {
                if (mounted) setCard(res.data)
            })
            .catch(() => {
                if (mounted) setCard(null)
            })
            .finally(() => {
                if (mounted) setLoading(false)
            })
        return () => {
            mounted = false
        }
    }, [studentId])

    if (loading) {
        return (
            <Card variant="institutional">
                <CardContent className="py-8 text-sm text-muted-foreground">
                    Gerando carteirinha estudantil digital...
                </CardContent>
            </Card>
        )
    }

    if (!card) {
        return (
            <Card variant="institutional">
                <CardContent className="py-8 text-sm text-muted-foreground">
                    Não foi possível carregar a carteirinha estudantil.
                </CardContent>
            </Card>
        )
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <IdCard
                        className="size-4 text-primary"
                        strokeWidth={1.75}
                    />
                    <h3 className="font-serif text-base font-semibold text-foreground">
                        Carteirinha Estudantil Digital
                    </h3>
                </div>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => window.print()}
                    className="print:hidden"
                >
                    <Printer className="size-4" />
                    <span>Imprimir Carteirinha</span>
                </Button>
            </div>

            <div className="max-w-lg overflow-hidden rounded-xl border border-primary/25 bg-card shadow-sm">
                <div className="flex items-center justify-between bg-sidebar px-5 py-3.5 text-sidebar-foreground">
                    <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center overflow-hidden rounded-md bg-white p-0.5">
                            <Image
                                src={SCHOOL_INFO.logoPath}
                                alt={SCHOOL_INFO.name}
                                width={36}
                                height={36}
                                className="size-full scale-125 object-contain"
                            />
                        </div>
                        <div>
                            <p className="font-serif text-sm font-semibold leading-tight">
                                {SCHOOL_INFO.name}
                            </p>
                            <p className="text-[11px] text-sidebar-foreground/75">
                                Identificação Estudantil · Ano{' '}
                                {card.academic_year}
                            </p>
                        </div>
                    </div>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-sidebar-primary">
                        Ativo
                    </span>
                </div>

                <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-4">
                        <Avatar className="size-16 border border-border">
                            <AvatarFallback className="bg-primary/10 font-serif text-lg font-semibold text-primary">
                                {getUserInitials(card.full_name)}
                            </AvatarFallback>
                        </Avatar>
                        <div className="space-y-1">
                            <p className="font-serif text-base font-semibold text-foreground">
                                {card.full_name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {card.group || 'Turma não atribuída'}
                            </p>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs">
                                <div>
                                    <span className="text-muted-foreground">
                                        Matrícula:{' '}
                                    </span>
                                    <span className="font-mono font-semibold tabular-nums text-foreground">
                                        {card.registration_number}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-muted-foreground">
                                        Validade:{' '}
                                    </span>
                                    <span className="font-medium tabular-nums text-foreground">
                                        {card.valid_until}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col items-center gap-1.5 border-t border-border/70 pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
                        <Image
                            src={card.qr_data_uri}
                            alt="QR Code de validação da carteirinha"
                            width={96}
                            height={96}
                            unoptimized
                            className="rounded border bg-white p-1"
                        />
                        <Link
                            href={`/verify/${card.verification_hash}`}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline print:hidden"
                        >
                            <span>Validar QR</span>
                            <ExternalLink className="size-3" />
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    )
}
