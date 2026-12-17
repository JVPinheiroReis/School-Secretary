'use client'

import {
    Check,
    ExternalLink,
    FileBadge2,
    FileDown,
    FileUp,
    Plus,
    X,
} from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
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
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { ROUTES } from '@/config'
import { useUser } from '@/hooks/useUser'
import { formatDateBr } from '@/lib/formatters'
import api from '@/services/api'
import { UserRole } from '@/types/user'
import { openPdfInline } from '@/utils/download-file'

interface AbsenceJustificationProps {
    id: number
    student: number
    date: string
    reason: string
    attachment?: string | null
    status: 'PENDING' | 'APPROVED' | 'REJECTED'
    reviewed_by_name?: string | null
    review_notes?: string
}

interface IssuedDeclarationProps {
    id: number
    student: number
    declaration_type: 'ENROLLMENT' | 'ATTENDANCE' | 'ANNUAL_CLEARANCE'
    verification_hash: string
    issued_at: string
}

const JUST_STATUS: Record<string, { label: string; className: string }> = {
    PENDING: { label: 'Em análise', className: 'text-status-recovery' },
    APPROVED: { label: 'Abonada', className: 'text-status-approved' },
    REJECTED: { label: 'Indeferida', className: 'text-status-failed' },
}

const DECL_LABELS: Record<string, string> = {
    ENROLLMENT: 'Declaração de Matrícula',
    ATTENDANCE: 'Declaração de Frequência',
    ANNUAL_CLEARANCE: 'Quitação Anual',
}

function getTodayIso(): string {
    return new Date().toISOString().split('T')[0]
}

export function AbsenceJustificationsPanel({
    studentId,
    onUpdated,
}: {
    studentId: number
    onUpdated?: () => void
}) {
    const { data: userInfo } = useUser()
    const isStaff =
        userInfo?.role === UserRole.STAFF ||
        userInfo?.role === UserRole.SUPERUSER
    const canSubmit =
        isStaff ||
        userInfo?.role === UserRole.GUARDIAN ||
        userInfo?.role === UserRole.STUDENT

    const [items, setItems] = useState<AbsenceJustificationProps[]>([])
    const [loading, setLoading] = useState(true)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [date, setDate] = useState(getTodayIso())
    const [reason, setReason] = useState('')
    const [file, setFile] = useState<File | null>(null)
    const [saving, setSaving] = useState(false)

    const fetchItems = useCallback(async () => {
        setLoading(true)
        try {
            const res = await api.get<AbsenceJustificationProps[]>(
                ROUTES.ABSENCE_JUSTIFICATIONS,
            )
            const list = Array.isArray(res.data) ? res.data : []
            setItems(list.filter((i) => i.student === studentId))
        } catch {
            setItems([])
        } finally {
            setLoading(false)
        }
    }, [studentId])

    useEffect(() => {
        void fetchItems()
    }, [fetchItems])

    const handleSubmit = async () => {
        if (!date || reason.trim().length < 3) {
            toast.error('Informe a data da falta e o motivo.')
            return
        }
        setSaving(true)
        try {
            const fd = new FormData()
            fd.append('student', String(studentId))
            fd.append('date', date)
            fd.append('reason', reason.trim())
            if (file) fd.append('attachment', file)

            await api.post(ROUTES.ABSENCE_JUSTIFICATIONS, fd, {
                headers: { 'Content-Type': 'multipart/form-data' },
            })
            toast.success('Justificativa enviada para análise da secretaria.')
            setDialogOpen(false)
            setReason('')
            setFile(null)
            void fetchItems()
        } catch {
            toast.error('Não foi possível enviar a justificativa.')
        } finally {
            setSaving(false)
        }
    }

    const handleReview = async (id: number, action: 'approve' | 'reject') => {
        try {
            const url = (
                action === 'approve'
                    ? ROUTES.ABSENCE_JUSTIFICATION_APPROVE
                    : ROUTES.ABSENCE_JUSTIFICATION_REJECT
            ).replace('{id}', String(id))
            await api.post(url, {})
            toast.success(
                action === 'approve'
                    ? 'Falta abonada com sucesso.'
                    : 'Justificativa indeferida.',
            )
            void fetchItems()
            onUpdated?.()
        } catch {
            toast.error('Não foi possível processar a justificativa.')
        }
    }

    return (
        <Card variant="institutional">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <CardTitle className="text-base">
                        Justificativas de Faltas e Atestados
                    </CardTitle>
                    <CardDescription>
                        Envio de atestados médicos e acompanhamento de abonos
                    </CardDescription>
                </div>
                {canSubmit && (
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setDialogOpen(true)}
                    >
                        <FileUp className="size-4" />
                        <span>Enviar Justificativa</span>
                    </Button>
                )}
            </CardHeader>
            <CardContent className="overflow-x-auto">
                {loading ? (
                    <p className="py-4 text-sm text-muted-foreground">
                        Carregando justificativas...
                    </p>
                ) : items.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">
                        Nenhuma justificativa de falta enviada.
                    </p>
                ) : (
                    <Table bordered>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-28">Data</TableHead>
                                <TableHead>Motivo / Atestado</TableHead>
                                <TableHead className="w-28">Situação</TableHead>
                                {isStaff && (
                                    <TableHead className="w-36 text-right">
                                        Análise
                                    </TableHead>
                                )}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {items.map((item) => {
                                const meta =
                                    JUST_STATUS[item.status] ??
                                    JUST_STATUS.PENDING
                                return (
                                    <TableRow key={item.id}>
                                        <TableCell className="tabular-nums font-medium">
                                            {formatDateBr(item.date)}
                                        </TableCell>
                                        <TableCell className="whitespace-normal">
                                            <p>{item.reason}</p>
                                            {item.attachment && (
                                                <a
                                                    href={item.attachment}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="text-xs font-medium text-primary hover:underline"
                                                >
                                                    Ver atestado anexado
                                                </a>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <span
                                                className={`font-medium ${meta.className}`}
                                            >
                                                {meta.label}
                                            </span>
                                        </TableCell>
                                        {isStaff && (
                                            <TableCell className="text-right">
                                                {item.status === 'PENDING' ? (
                                                    <div className="inline-flex gap-1">
                                                        <Button
                                                            type="button"
                                                            size="xs"
                                                            onClick={() =>
                                                                void handleReview(
                                                                    item.id,
                                                                    'approve',
                                                                )
                                                            }
                                                        >
                                                            <Check className="size-3.5" />
                                                            <span>Abonar</span>
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="xs"
                                                            aria-label="Indeferir"
                                                            onClick={() =>
                                                                void handleReview(
                                                                    item.id,
                                                                    'reject',
                                                                )
                                                            }
                                                            className="text-muted-foreground hover:text-destructive"
                                                        >
                                                            <X className="size-3.5" />
                                                        </Button>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">
                                                        {item.reviewed_by_name ??
                                                            '—'}
                                                    </span>
                                                )}
                                            </TableCell>
                                        )}
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                    </Table>
                )}
            </CardContent>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            Enviar Justificativa / Atestado
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="space-y-1.5">
                            <Label>Data da Ausência</Label>
                            <Input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Motivo</Label>
                            <Textarea
                                rows={3}
                                placeholder="Ex.: Consulta médica ou atestado anexado"
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Atestado (Foto ou PDF — opcional)</Label>
                            <Input
                                type="file"
                                accept=".pdf,.png,.jpg,.jpeg"
                                onChange={(e) =>
                                    setFile(e.target.files?.[0] ?? null)
                                }
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDialogOpen(false)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleSubmit()}
                        >
                            {saving ? 'Enviando...' : 'Enviar'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </Card>
    )
}

export function OfficialDeclarationsPanel({
    studentId,
}: {
    studentId: number
}) {
    const [declarations, setDeclarations] = useState<IssuedDeclarationProps[]>(
        [],
    )
    const [issuing, setIssuing] = useState(false)

    const fetchDeclarations = useCallback(async () => {
        try {
            const res = await api.get<IssuedDeclarationProps[]>(
                ROUTES.DECLARATIONS,
            )
            const list = Array.isArray(res.data) ? res.data : []
            setDeclarations(list.filter((d) => d.student === studentId))
        } catch {
            setDeclarations([])
        }
    }, [studentId])

    useEffect(() => {
        void fetchDeclarations()
    }, [fetchDeclarations])

    const handleIssue = async (
        declarationType: 'ENROLLMENT' | 'ATTENDANCE' | 'ANNUAL_CLEARANCE',
    ) => {
        setIssuing(true)
        try {
            const res = await api.post<IssuedDeclarationProps>(
                ROUTES.DECLARATIONS,
                {
                    student: studentId,
                    declaration_type: declarationType,
                },
            )
            toast.success(
                'Declaração oficial emitida com QR Code de validação.',
            )
            void fetchDeclarations()
            void openPdfInline(
                ROUTES.DECLARATION_DOWNLOAD.replace(
                    '{id}',
                    String(res.data.id),
                ),
                `declaracao-${declarationType.toLowerCase()}.pdf`,
            )
        } catch {
            toast.error('Não foi possível emitir a declaração.')
        } finally {
            setIssuing(false)
        }
    }

    return (
        <Card variant="institutional">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <FileBadge2 className="size-4" strokeWidth={1.75} />
                    <span>Declarações Oficiais com QR Code</span>
                </CardTitle>
                <CardDescription>
                    Emita declarações em PDF com código de autenticidade
                    verificável publicamente
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={issuing}
                        onClick={() => void handleIssue('ENROLLMENT')}
                    >
                        <Plus className="size-3.5" />
                        <span>Declaração de Matrícula</span>
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={issuing}
                        onClick={() => void handleIssue('ATTENDANCE')}
                    >
                        <Plus className="size-3.5" />
                        <span>Declaração de Frequência</span>
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={issuing}
                        onClick={() => void handleIssue('ANNUAL_CLEARANCE')}
                    >
                        <Plus className="size-3.5" />
                        <span>Quitação Anual</span>
                    </Button>
                </div>

                {declarations.length > 0 && (
                    <div className="overflow-x-auto">
                        <Table bordered>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Documento</TableHead>
                                    <TableHead className="w-36">
                                        Emitida em
                                    </TableHead>
                                    <TableHead>Código de Validação</TableHead>
                                    <TableHead className="w-40 text-right">
                                        Ações
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {declarations.map((decl) => (
                                    <TableRow key={decl.id}>
                                        <TableCell className="font-medium">
                                            {DECL_LABELS[
                                                decl.declaration_type
                                            ] ?? decl.declaration_type}
                                        </TableCell>
                                        <TableCell className="tabular-nums text-xs text-muted-foreground">
                                            {new Date(
                                                decl.issued_at,
                                            ).toLocaleString('pt-BR')}
                                        </TableCell>
                                        <TableCell className="font-mono text-xs">
                                            <Link
                                                href={`/verify/${decl.verification_hash}`}
                                                className="inline-flex items-center gap-1 text-primary hover:underline"
                                            >
                                                <span>
                                                    {decl.verification_hash.slice(
                                                        0,
                                                        12,
                                                    )}
                                                    …
                                                </span>
                                                <ExternalLink className="size-3" />
                                            </Link>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button
                                                type="button"
                                                size="xs"
                                                variant="outline"
                                                onClick={() =>
                                                    void openPdfInline(
                                                        ROUTES.DECLARATION_DOWNLOAD.replace(
                                                            '{id}',
                                                            String(decl.id),
                                                        ),
                                                        `declaracao-${decl.id}.pdf`,
                                                    )
                                                }
                                            >
                                                <FileDown className="size-3.5" />
                                                <span>PDF</span>
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
