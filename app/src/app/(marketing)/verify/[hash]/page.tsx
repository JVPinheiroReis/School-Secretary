'use client'

import axios from 'axios'
import { CheckCircle2, ShieldAlert } from 'lucide-react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import { NAVIGATION, ROUTES } from '@/config'
import { SCHOOL_INFO } from '@/lib/school'

interface VerificationResult {
    valid: boolean
    declaration_type?: string
    student_name?: string
    registration_number?: string
    group?: string | null
    issued_at?: string
    verification_hash?: string
}

const DECLARATION_LABELS: Record<string, string> = {
    ENROLLMENT: 'Declaração de Matrícula',
    ATTENDANCE: 'Declaração de Frequência Escolar',
    ANNUAL_CLEARANCE: 'Declaração de Quitação Anual',
}

export default function VerifyDeclarationPage() {
    const params = useParams<{ hash: string }>()
    const hash = params?.hash ?? ''

    const [loading, setLoading] = useState(true)
    const [result, setResult] = useState<VerificationResult | null>(null)

    useEffect(() => {
        if (!hash) {
            setLoading(false)
            setResult({ valid: false })
            return
        }
        const url = ROUTES.DECLARATION_VERIFY.replace('{hash}', hash)
        void axios
            .get<VerificationResult>(url)
            .then((res) => setResult(res.data))
            .catch(() => setResult({ valid: false }))
            .finally(() => setLoading(false))
    }, [hash])

    return (
        <div className="flex min-h-screen items-center justify-center bg-background p-6">
            <div className="w-full max-w-lg space-y-5">
                <div className="text-center">
                    <p className="font-serif text-xl font-semibold text-foreground">
                        {SCHOOL_INFO.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        Portal de Validação de Documentos Oficiais
                    </p>
                </div>

                <Card variant="institutional" className="shadow-sm">
                    <CardHeader>
                        <CardTitle className="font-serif text-lg">
                            Autenticidade de Declaração
                        </CardTitle>
                        <CardDescription className="font-mono text-xs break-all">
                            Hash: {hash || '—'}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {loading ? (
                            <p className="py-6 text-center text-sm text-muted-foreground">
                                Verificando autenticidade do documento...
                            </p>
                        ) : result?.valid ? (
                            <>
                                <div className="flex items-start gap-2.5 rounded-md border border-status-approved/30 bg-status-approved-bg px-3.5 py-3 text-sm text-status-approved">
                                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                                    <span>
                                        Documento autêntico emitido pela{' '}
                                        {SCHOOL_INFO.shortName} do{' '}
                                        {SCHOOL_INFO.name}.
                                    </span>
                                </div>
                                <dl className="grid grid-cols-1 gap-3 border-t border-border/70 pt-4 text-sm sm:grid-cols-2">
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            Documento
                                        </dt>
                                        <dd className="font-medium text-foreground">
                                            {DECLARATION_LABELS[
                                                result.declaration_type ?? ''
                                            ] ?? result.declaration_type}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            Estudante
                                        </dt>
                                        <dd className="font-medium text-foreground">
                                            {result.student_name}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            Matrícula
                                        </dt>
                                        <dd className="font-mono tabular-nums text-foreground">
                                            {result.registration_number}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            Turma
                                        </dt>
                                        <dd className="text-foreground">
                                            {result.group || '—'}
                                        </dd>
                                    </div>
                                    <div className="sm:col-span-2">
                                        <dt className="text-xs text-muted-foreground">
                                            Emitido em
                                        </dt>
                                        <dd className="tabular-nums text-foreground">
                                            {result.issued_at
                                                ? new Date(
                                                      result.issued_at,
                                                  ).toLocaleString('pt-BR')
                                                : '—'}
                                        </dd>
                                    </div>
                                </dl>
                            </>
                        ) : (
                            <div className="flex items-start gap-2.5 rounded-md border border-status-failed/30 bg-status-failed-bg px-3.5 py-3 text-sm text-status-failed">
                                <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                                <span>
                                    Documento não encontrado ou código de
                                    validação inválido.
                                </span>
                            </div>
                        )}

                        <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="w-full"
                        >
                            <Link href={NAVIGATION.LOGIN}>
                                Acessar Portal Escolar
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
