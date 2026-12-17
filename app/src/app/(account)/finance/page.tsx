'use client'

import {
    CheckCircle2,
    Copy,
    CreditCard,
    FileDown,
    Plus,
    QrCode,
    Receipt,
} from 'lucide-react'
import Image from 'next/image'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { FullScreenLoading } from '@/components/FullScreenLoading'
import { PageHeader } from '@/components/school/PageHeader'
import { Button } from '@/components/ui/button'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { ROUTES } from '@/config'
import { useStudents } from '@/hooks/useStudents'
import { useUser } from '@/hooks/useUser'
import { formatDateBr } from '@/lib/formatters'
import api from '@/services/api'
import type { StudentCompactProps } from '@/types/student'
import { UserRole } from '@/types/user'
import { openPdfInline } from '@/utils/download-file'

interface TuitionProps {
    id: number
    student: number
    student_details?: StudentCompactProps
    amount: string | number
    due_date: string
    payment_date?: string | null
    status: 'PENDING' | 'PAID' | 'OVERDUE' | 'CANCELLED'
    payment_method?: string
    transaction_code?: string
    receipt_code?: string
    reference_month: string
}

interface CheckoutInfo {
    payment_method: 'PIX' | 'BOLETO'
    transaction_code: string
    pix_code?: string
    qr_data_uri?: string
    digitable_line?: string
    amount: number
}

const STATUS_META: Record<string, { label: string; className: string }> = {
    PAID: { label: 'Paga', className: 'text-status-approved' },
    PENDING: { label: 'Pendente', className: 'text-status-recovery' },
    OVERDUE: { label: 'Vencida', className: 'text-status-failed' },
    CANCELLED: { label: 'Cancelada', className: 'text-muted-foreground' },
}

function formatBrl(value: number | string): string {
    return Number(value || 0).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
    })
}

function getTodayIso(): string {
    return new Date().toISOString().split('T')[0]
}

export default function FinancePage() {
    const { data: userInfo, loading: loadingUser } = useUser()
    const isStaff =
        userInfo?.role === UserRole.STAFF ||
        userInfo?.role === UserRole.SUPERUSER
    const canView = userInfo?.role && userInfo.role !== UserRole.PROFESSOR

    const { data: students } = useStudents(isStaff)
    const [tuitions, setTuitions] = useState<TuitionProps[]>([])
    const [loading, setLoading] = useState(true)
    const [statusFilter, setStatusFilter] = useState<string>('ALL')

    // Create tuition modal (STAFF)
    const [createOpen, setCreateOpen] = useState(false)
    const [studentId, setStudentId] = useState('')
    const [amount, setAmount] = useState('650.00')
    const [dueDate, setDueDate] = useState(getTodayIso())
    const [refMonth, setRefMonth] = useState(getTodayIso().slice(0, 8) + '01')
    const [savingCreate, setSavingCreate] = useState(false)

    // Simulated Pix / Boleto checkout modal
    const [payingTuition, setPayingTuition] = useState<TuitionProps | null>(
        null,
    )
    const [payMethod, setPayMethod] = useState<'PIX' | 'BOLETO'>('PIX')
    const [checkoutInfo, setCheckoutInfo] = useState<CheckoutInfo | null>(null)
    const [loadingCheckout, setLoadingCheckout] = useState(false)
    const [settling, setSettling] = useState(false)

    const fetchTuitions = useCallback(async () => {
        setLoading(true)
        try {
            const res = await api.get<TuitionProps[]>(ROUTES.TUITIONS)
            setTuitions(Array.isArray(res.data) ? res.data : [])
        } catch {
            setTuitions([])
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        if (!loadingUser && canView) {
            void fetchTuitions()
        } else if (!loadingUser) {
            setLoading(false)
        }
    }, [loadingUser, canView, fetchTuitions])

    const summary = useMemo(() => {
        let paidCount = 0
        let pendingCount = 0
        let overdueCount = 0
        let paidAmount = 0
        let openAmount = 0
        for (const t of tuitions) {
            const val = Number(t.amount || 0)
            if (t.status === 'PAID') {
                paidCount += 1
                paidAmount += val
            } else if (t.status === 'OVERDUE') {
                overdueCount += 1
                openAmount += val
            } else if (t.status === 'PENDING') {
                pendingCount += 1
                openAmount += val
            }
        }
        return { paidCount, pendingCount, overdueCount, paidAmount, openAmount }
    }, [tuitions])

    const filteredTuitions = useMemo(() => {
        if (statusFilter === 'ALL') return tuitions
        return tuitions.filter((t) => t.status === statusFilter)
    }, [tuitions, statusFilter])

    const startCheckout = async (
        tuition: TuitionProps,
        method: 'PIX' | 'BOLETO',
    ) => {
        setPayingTuition(tuition)
        setPayMethod(method)
        setCheckoutInfo(null)
        setLoadingCheckout(true)
        try {
            const url = ROUTES.TUITION_CHECKOUT.replace(
                '{id}',
                String(tuition.id),
            )
            const res = await api.post<CheckoutInfo>(url, {
                payment_method: method,
            })
            setCheckoutInfo(res.data)
        } catch {
            toast.error('Não foi possível gerar os dados de pagamento.')
        } finally {
            setLoadingCheckout(false)
        }
    }

    const confirmSettlement = async () => {
        if (!payingTuition) return
        setSettling(true)
        try {
            const url = ROUTES.TUITION_PAY.replace(
                '{id}',
                String(payingTuition.id),
            )
            await api.post(url, {
                payment_method: payMethod,
                transaction_code: checkoutInfo?.transaction_code ?? '',
            })
            toast.success('Pagamento confirmado e recibo disponível em PDF.')
            setPayingTuition(null)
            void fetchTuitions()
        } catch {
            toast.error('Não foi possível confirmar a baixa da mensalidade.')
        } finally {
            setSettling(false)
        }
    }

    const handleCreateTuition = async () => {
        if (!studentId || !amount || !dueDate) {
            toast.error('Preencha estudante, valor e vencimento.')
            return
        }
        setSavingCreate(true)
        try {
            await api.post(ROUTES.TUITIONS, {
                student: Number(studentId),
                amount: Number(amount.replace(',', '.')).toFixed(2),
                due_date: dueDate,
                reference_month: refMonth,
                status: 'PENDING',
            })
            toast.success('Mensalidade gerada com sucesso.')
            setCreateOpen(false)
            void fetchTuitions()
        } catch {
            toast.error('Não foi possível criar a mensalidade.')
        } finally {
            setSavingCreate(false)
        }
    }

    if (loadingUser || loading) return <FullScreenLoading />

    if (!canView) {
        return (
            <div className="min-w-0 space-y-6">
                <PageHeader
                    title="Financeiro"
                    description="Módulo disponível para secretaria, responsáveis e estudantes."
                />
                <Card variant="institutional">
                    <CardContent className="py-8 text-sm text-muted-foreground">
                        O módulo financeiro não está habilitado para o perfil
                        docente.
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
        <div className="min-w-0 space-y-6">
            <PageHeader
                title="Gestão Financeira"
                description="Mensalidades, histórico de pagamentos, checkout Pix/Boleto, recibos e relatório financeiro em PDF."
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                                void openPdfInline(
                                    ROUTES.DOWNLOAD_FINANCIAL_REPORT,
                                    'relatorio-financeiro.pdf',
                                )
                            }
                        >
                            <FileDown className="size-4" strokeWidth={1.75} />
                            <span>Relatório PDF</span>
                        </Button>
                        {isStaff && (
                            <Button
                                type="button"
                                size="sm"
                                onClick={() => {
                                    setStudentId(
                                        students[0]
                                            ? String(students[0].id)
                                            : '',
                                    )
                                    setCreateOpen(true)
                                }}
                            >
                                <Plus className="size-4" />
                                <span>Nova Mensalidade</span>
                            </Button>
                        )}
                    </div>
                }
            />

            {/* Unified summary strip */}
            <div className="grid grid-cols-2 divide-y rounded-lg border bg-card sm:divide-x sm:divide-y-0 lg:grid-cols-4">
                <div className="px-5 py-4">
                    <p className="text-xs font-medium text-muted-foreground">
                        Total Quitado
                    </p>
                    <p className="mt-1 font-serif text-xl font-semibold tabular-nums text-status-approved">
                        {formatBrl(summary.paidAmount)}
                    </p>
                </div>
                <div className="px-5 py-4">
                    <p className="text-xs font-medium text-muted-foreground">
                        Em Aberto
                    </p>
                    <p className="mt-1 font-serif text-xl font-semibold tabular-nums text-foreground">
                        {formatBrl(summary.openAmount)}
                    </p>
                </div>
                <div className="px-5 py-4">
                    <p className="text-xs font-medium text-muted-foreground">
                        Mensalidades Pagas
                    </p>
                    <p className="mt-1 font-serif text-xl font-semibold tabular-nums text-foreground">
                        {summary.paidCount}
                    </p>
                </div>
                <div className="px-5 py-4">
                    <p className="text-xs font-medium text-muted-foreground">
                        Vencidas / Pendentes
                    </p>
                    <p
                        className={`mt-1 font-serif text-xl font-semibold tabular-nums ${
                            summary.overdueCount > 0
                                ? 'text-status-failed'
                                : 'text-foreground'
                        }`}
                    >
                        {summary.overdueCount} / {summary.pendingCount}
                    </p>
                </div>
            </div>

            <Card variant="institutional">
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <CardTitle className="text-base">
                            Mensalidades e Pagamentos
                        </CardTitle>
                        <CardDescription>
                            Filtre inadimplentes, realize pagamento via Pix ou
                            Boleto e emita recibos
                        </CardDescription>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                        {(
                            [
                                ['ALL', 'Todas'],
                                ['PENDING', 'Pendentes'],
                                ['OVERDUE', 'Vencidas'],
                                ['PAID', 'Pagas'],
                            ] as const
                        ).map(([val, label]) => (
                            <Button
                                key={val}
                                type="button"
                                size="xs"
                                variant={
                                    statusFilter === val ? 'default' : 'outline'
                                }
                                onClick={() => setStatusFilter(val)}
                            >
                                {label}
                            </Button>
                        ))}
                    </div>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                    {filteredTuitions.length === 0 ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            Nenhuma mensalidade encontrada para o filtro
                            selecionado.
                        </p>
                    ) : (
                        <Table bordered>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Estudante</TableHead>
                                    <TableHead className="w-28">
                                        Referência
                                    </TableHead>
                                    <TableHead className="w-28">
                                        Vencimento
                                    </TableHead>
                                    <TableHead className="w-32 text-right">
                                        Valor
                                    </TableHead>
                                    <TableHead className="w-28">
                                        Situação
                                    </TableHead>
                                    <TableHead className="w-44 text-right">
                                        Ações
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredTuitions.map((t) => {
                                    const meta =
                                        STATUS_META[t.status] ??
                                        STATUS_META.PENDING
                                    return (
                                        <TableRow key={t.id}>
                                            <TableCell className="font-medium">
                                                {t.student_details?.full_name ??
                                                    `Aluno #${t.student}`}
                                            </TableCell>
                                            <TableCell className="tabular-nums text-muted-foreground">
                                                {t.reference_month.slice(0, 7)}
                                            </TableCell>
                                            <TableCell className="tabular-nums">
                                                {formatDateBr(t.due_date)}
                                            </TableCell>
                                            <TableCell className="text-right font-semibold tabular-nums">
                                                {formatBrl(t.amount)}
                                            </TableCell>
                                            <TableCell>
                                                <span
                                                    className={`font-medium ${meta.className}`}
                                                >
                                                    {meta.label}
                                                </span>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {t.status === 'PAID' ? (
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="xs"
                                                        onClick={() =>
                                                            void openPdfInline(
                                                                ROUTES.TUITION_RECEIPT.replace(
                                                                    '{id}',
                                                                    String(
                                                                        t.id,
                                                                    ),
                                                                ),
                                                                `recibo-${t.receipt_code || t.id}.pdf`,
                                                            )
                                                        }
                                                    >
                                                        <Receipt className="size-3.5" />
                                                        <span>Recibo PDF</span>
                                                    </Button>
                                                ) : t.status !== 'CANCELLED' ? (
                                                    <Button
                                                        type="button"
                                                        size="xs"
                                                        onClick={() =>
                                                            void startCheckout(
                                                                t,
                                                                'PIX',
                                                            )
                                                        }
                                                    >
                                                        <CreditCard className="size-3.5" />
                                                        <span>
                                                            Pagar (Pix/Boleto)
                                                        </span>
                                                    </Button>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">
                                                        —
                                                    </span>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    )
                                })}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            {/* Simulated Pix / Boleto Checkout Dialog */}
            <Dialog
                open={Boolean(payingTuition)}
                onOpenChange={(open) => {
                    if (!open) setPayingTuition(null)
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <QrCode className="size-4" />
                            <span>Pagamento da Mensalidade</span>
                        </DialogTitle>
                        <DialogDescription>
                            {payingTuition?.student_details?.full_name} ·{' '}
                            {payingTuition
                                ? formatBrl(payingTuition.amount)
                                : ''}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-2">
                        <div className="flex gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant={
                                    payMethod === 'PIX' ? 'default' : 'outline'
                                }
                                className="flex-1"
                                onClick={() =>
                                    payingTuition &&
                                    void startCheckout(payingTuition, 'PIX')
                                }
                            >
                                Pix Instantâneo
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant={
                                    payMethod === 'BOLETO'
                                        ? 'default'
                                        : 'outline'
                                }
                                className="flex-1"
                                onClick={() =>
                                    payingTuition &&
                                    void startCheckout(payingTuition, 'BOLETO')
                                }
                            >
                                Boleto Bancário
                            </Button>
                        </div>

                        {loadingCheckout ? (
                            <p className="py-6 text-center text-sm text-muted-foreground">
                                Gerando cobrança...
                            </p>
                        ) : checkoutInfo ? (
                            <div className="space-y-3 rounded-md border border-border/70 p-4">
                                {checkoutInfo.qr_data_uri && (
                                    <div className="flex justify-center">
                                        <Image
                                            src={checkoutInfo.qr_data_uri}
                                            alt="QR Code Pix"
                                            width={160}
                                            height={160}
                                            unoptimized
                                            className="rounded border bg-white p-1.5"
                                        />
                                    </div>
                                )}
                                <div className="space-y-1">
                                    <p className="text-xs font-medium text-muted-foreground">
                                        {payMethod === 'PIX'
                                            ? 'Pix Copia e Cola'
                                            : 'Linha Digitável'}
                                    </p>
                                    <div className="flex items-center gap-2">
                                        <code className="block flex-1 break-all rounded bg-muted px-2.5 py-1.5 font-mono text-[11px]">
                                            {checkoutInfo.pix_code ||
                                                checkoutInfo.digitable_line}
                                        </code>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="xs"
                                            onClick={() => {
                                                void navigator.clipboard?.writeText(
                                                    checkoutInfo.pix_code ||
                                                        checkoutInfo.digitable_line ||
                                                        '',
                                                )
                                                toast.success('Código copiado.')
                                            }}
                                        >
                                            <Copy className="size-3.5" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        ) : null}
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setPayingTuition(null)}
                        >
                            Fechar
                        </Button>
                        <Button
                            type="button"
                            disabled={settling || !checkoutInfo}
                            onClick={() => void confirmSettlement()}
                        >
                            <CheckCircle2 className="size-4" />
                            <span>
                                {settling
                                    ? 'Confirmando...'
                                    : 'Confirmar pagamento'}
                            </span>
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Create Tuition Dialog (STAFF) */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Nova Mensalidade</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="space-y-1.5">
                            <Label>Estudante</Label>
                            <Select
                                value={studentId}
                                onValueChange={setStudentId}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecione" />
                                </SelectTrigger>
                                <SelectContent>
                                    {students.map((s) => (
                                        <SelectItem
                                            key={s.id}
                                            value={String(s.id)}
                                        >
                                            {s.full_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label>Valor (R$)</Label>
                            <Input
                                type="number"
                                step="0.01"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label>Mês de Referência</Label>
                                <Input
                                    type="date"
                                    value={refMonth}
                                    onChange={(e) =>
                                        setRefMonth(e.target.value)
                                    }
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Vencimento</Label>
                                <Input
                                    type="date"
                                    value={dueDate}
                                    onChange={(e) => setDueDate(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setCreateOpen(false)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            disabled={savingCreate}
                            onClick={() => void handleCreateTuition()}
                        >
                            {savingCreate ? 'Salvando...' : 'Gerar mensalidade'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
