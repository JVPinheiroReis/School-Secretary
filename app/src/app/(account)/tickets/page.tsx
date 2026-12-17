'use client'

import { MessageSquare, Plus, Send } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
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
import { Textarea } from '@/components/ui/textarea'
import { ROUTES } from '@/config'
import { useUser } from '@/hooks/useUser'
import api from '@/services/api'
import { UserRole } from '@/types/user'

interface TicketMessageProps {
    id: number
    sender_name: string
    sender_role: string
    body: string
    created_at: string
}

interface SupportTicketProps {
    id: number
    protocol: string
    requester_name: string
    student_name?: string | null
    category: 'DOCUMENT' | 'FINANCIAL' | 'ACADEMIC' | 'OTHER'
    subject: string
    status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'
    updated_at: string
    messages: TicketMessageProps[]
}

const CATEGORY_LABELS: Record<string, string> = {
    DOCUMENT: 'Documentos',
    FINANCIAL: 'Financeiro',
    ACADEMIC: 'Acadêmico',
    OTHER: 'Outro',
}

const STATUS_META: Record<string, { label: string; className: string }> = {
    OPEN: { label: 'Aberto', className: 'text-status-info' },
    IN_PROGRESS: { label: 'Em atendimento', className: 'text-status-recovery' },
    RESOLVED: { label: 'Resolvido', className: 'text-status-approved' },
    CLOSED: { label: 'Encerrado', className: 'text-muted-foreground' },
}

export default function TicketsPage() {
    const { data: userInfo, loading: loadingUser } = useUser()
    const isStaff =
        userInfo?.role === UserRole.STAFF ||
        userInfo?.role === UserRole.SUPERUSER

    const [tickets, setTickets] = useState<SupportTicketProps[]>([])
    const [selectedId, setSelectedId] = useState<number | null>(null)
    const [loading, setLoading] = useState(true)

    // New ticket modal
    const [newOpen, setNewOpen] = useState(false)
    const [category, setCategory] = useState('DOCUMENT')
    const [subject, setSubject] = useState('')
    const [message, setMessage] = useState('')
    const [creating, setCreating] = useState(false)

    // Reply box
    const [replyBody, setReplyBody] = useState('')
    const [sendingReply, setSendingReply] = useState(false)

    const fetchTickets = useCallback(async () => {
        setLoading(true)
        try {
            const res = await api.get<SupportTicketProps[]>(ROUTES.TICKETS)
            const list = Array.isArray(res.data) ? res.data : []
            setTickets(list)
            setSelectedId((prev) => prev ?? list[0]?.id ?? null)
        } catch {
            setTickets([])
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        if (!loadingUser) {
            void fetchTickets()
        }
    }, [loadingUser, fetchTickets])

    const selectedTicket = tickets.find((t) => t.id === selectedId) ?? null

    const handleCreateTicket = async () => {
        if (!subject.trim() || !message.trim()) {
            toast.error('Informe o assunto e a mensagem inicial.')
            return
        }
        setCreating(true)
        try {
            const res = await api.post<SupportTicketProps>(ROUTES.TICKETS, {
                category,
                subject: subject.trim(),
                message: message.trim(),
            })
            toast.success(`Chamado ${res.data.protocol} aberto com sucesso.`)
            setNewOpen(false)
            setSubject('')
            setMessage('')
            setSelectedId(res.data.id)
            void fetchTickets()
        } catch {
            toast.error('Não foi possível abrir o chamado.')
        } finally {
            setCreating(false)
        }
    }

    const handleSendReply = async () => {
        if (!selectedTicket || !replyBody.trim()) return
        setSendingReply(true)
        try {
            await api.post(
                ROUTES.TICKET_REPLY.replace('{id}', String(selectedTicket.id)),
                { body: replyBody.trim() },
            )
            setReplyBody('')
            void fetchTickets()
        } catch {
            toast.error('Não foi possível enviar a resposta.')
        } finally {
            setSendingReply(false)
        }
    }

    const handleUpdateStatus = async (status: string) => {
        if (!selectedTicket) return
        try {
            await api.post(
                ROUTES.TICKET_STATUS.replace('{id}', String(selectedTicket.id)),
                { status },
            )
            toast.success('Situação do chamado atualizada.')
            void fetchTickets()
        } catch {
            toast.error('Não foi possível atualizar a situação.')
        }
    }

    if (loadingUser || loading) return <FullScreenLoading />

    return (
        <div className="min-w-0 space-y-6">
            <PageHeader
                title="Chamados à Secretaria"
                description="Canal protocolado para solicitação de documentos, dúvidas financeiras e atendimento às famílias."
                actions={
                    <Button
                        type="button"
                        size="sm"
                        onClick={() => setNewOpen(true)}
                    >
                        <Plus className="size-4" />
                        <span>Novo Chamado</span>
                    </Button>
                }
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                    <Card variant="institutional">
                        <CardHeader>
                            <CardTitle className="text-base">
                                Protocolos ({tickets.length})
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            {tickets.length === 0 ? (
                                <p className="py-8 text-center text-sm text-muted-foreground">
                                    Nenhum chamado registrado.
                                </p>
                            ) : (
                                tickets.map((t) => {
                                    const meta =
                                        STATUS_META[t.status] ??
                                        STATUS_META.OPEN
                                    const active = t.id === selectedId
                                    return (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => setSelectedId(t.id)}
                                            className={`w-full rounded-md border p-3 text-left transition-colors cursor-pointer ${
                                                active
                                                    ? 'border-primary bg-accent/50'
                                                    : 'border-border/70 hover:bg-muted/40'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2 text-xs">
                                                <span className="font-mono font-semibold text-primary">
                                                    {t.protocol}
                                                </span>
                                                <span
                                                    className={`font-medium ${meta.className}`}
                                                >
                                                    {meta.label}
                                                </span>
                                            </div>
                                            <p className="mt-1 truncate text-sm font-medium text-foreground">
                                                {t.subject}
                                            </p>
                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                {CATEGORY_LABELS[t.category] ??
                                                    t.category}{' '}
                                                · {t.requester_name}
                                            </p>
                                        </button>
                                    )
                                })
                            )}
                        </CardContent>
                    </Card>
                </div>

                <div className="lg:col-span-7">
                    <Card variant="institutional">
                        {selectedTicket ? (
                            <>
                                <CardHeader className="flex flex-col gap-3 border-b border-border/70 sm:flex-row sm:items-start sm:justify-between">
                                    <div>
                                        <CardTitle className="text-base">
                                            {selectedTicket.protocol} ·{' '}
                                            {selectedTicket.subject}
                                        </CardTitle>
                                        <CardDescription>
                                            Solicitante:{' '}
                                            {selectedTicket.requester_name} ·{' '}
                                            {CATEGORY_LABELS[
                                                selectedTicket.category
                                            ] ?? selectedTicket.category}
                                        </CardDescription>
                                    </div>
                                    {isStaff && (
                                        <Select
                                            value={selectedTicket.status}
                                            onValueChange={(v) =>
                                                void handleUpdateStatus(v)
                                            }
                                        >
                                            <SelectTrigger className="w-40">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="OPEN">
                                                    Aberto
                                                </SelectItem>
                                                <SelectItem value="IN_PROGRESS">
                                                    Em atendimento
                                                </SelectItem>
                                                <SelectItem value="RESOLVED">
                                                    Resolvido
                                                </SelectItem>
                                                <SelectItem value="CLOSED">
                                                    Encerrado
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                </CardHeader>
                                <CardContent className="space-y-4 pt-4">
                                    <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
                                        {selectedTicket.messages.length ===
                                        0 ? (
                                            <p className="text-sm text-muted-foreground">
                                                Sem mensagens registradas.
                                            </p>
                                        ) : (
                                            selectedTicket.messages.map(
                                                (msg) => (
                                                    <div
                                                        key={msg.id}
                                                        className="rounded-md border border-border/70 bg-muted/25 p-3"
                                                    >
                                                        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                                                            <span className="font-semibold text-foreground">
                                                                {
                                                                    msg.sender_name
                                                                }
                                                            </span>
                                                            <span className="tabular-nums">
                                                                {new Date(
                                                                    msg.created_at,
                                                                ).toLocaleString(
                                                                    'pt-BR',
                                                                )}
                                                            </span>
                                                        </div>
                                                        <p className="mt-1.5 whitespace-pre-wrap text-sm text-foreground/90">
                                                            {msg.body}
                                                        </p>
                                                    </div>
                                                ),
                                            )
                                        )}
                                    </div>

                                    {selectedTicket.status !== 'CLOSED' && (
                                        <div className="flex gap-2 border-t border-border/70 pt-3">
                                            <Input
                                                placeholder="Escreva sua resposta..."
                                                value={replyBody}
                                                onChange={(e) =>
                                                    setReplyBody(e.target.value)
                                                }
                                            />
                                            <Button
                                                type="button"
                                                size="sm"
                                                disabled={
                                                    sendingReply ||
                                                    !replyBody.trim()
                                                }
                                                onClick={() =>
                                                    void handleSendReply()
                                                }
                                            >
                                                <Send className="size-4" />
                                                <span>Enviar</span>
                                            </Button>
                                        </div>
                                    )}
                                </CardContent>
                            </>
                        ) : (
                            <CardContent className="flex flex-col items-center gap-2 py-14 text-center text-muted-foreground">
                                <MessageSquare className="size-8 opacity-50" />
                                <p className="text-sm">
                                    Selecione um protocolo ao lado ou abra um
                                    novo chamado.
                                </p>
                            </CardContent>
                        )}
                    </Card>
                </div>
            </div>

            <Dialog open={newOpen} onOpenChange={setNewOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Abrir Chamado à Secretaria</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="space-y-1.5">
                            <Label>Categoria</Label>
                            <Select
                                value={category}
                                onValueChange={setCategory}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {Object.entries(CATEGORY_LABELS).map(
                                        ([val, lbl]) => (
                                            <SelectItem key={val} value={val}>
                                                {lbl}
                                            </SelectItem>
                                        ),
                                    )}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label>Assunto</Label>
                            <Input
                                placeholder="Ex.: Solicitação de declaração assinada"
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Descrição</Label>
                            <Textarea
                                rows={4}
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setNewOpen(false)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            disabled={creating}
                            onClick={() => void handleCreateTicket()}
                        >
                            {creating ? 'Abrindo...' : 'Abrir chamado'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
