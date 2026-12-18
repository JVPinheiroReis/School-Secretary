'use client'

import { BellRing, CheckCheck, Inbox, Send, Settings2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { FullScreenError } from '@/components/FullScreenError'
import { FullScreenLoading } from '@/components/FullScreenLoading'
import { PageHeader } from '@/components/school/PageHeader'
import { Badge } from '@/components/ui/badge'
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ROUTES } from '@/config'
import { useGroups } from '@/hooks/useGroup'
import { useNotification } from '@/hooks/useNotification'
import { useUser } from '@/hooks/useUser'
import api from '@/services/api'
import type {
    NotificationPreferenceProps,
    NotificationReadReceiptBatch,
} from '@/types/notification'
import { UserRole } from '@/types/user'

const notificationTypeLabels: Record<string, string> = {
    GRADE: 'Nota',
    ABSENCE: 'Falta',
    WARNING: 'Advertência',
    SUSPENSION: 'Suspensão',
    EVENT: 'Evento',
    ASSIGNMENT: 'Trabalho',
    EXAM: 'Prova',
    PAYMENT: 'Financeiro',
    GENERAL: 'Comunicado',
}

type BadgeVariant =
    'institutional' | 'approved' | 'recovery' | 'failed' | 'info' | 'neutral'

const notificationTypeVariants: Record<string, BadgeVariant> = {
    GRADE: 'info',
    ABSENCE: 'recovery',
    WARNING: 'recovery',
    SUSPENSION: 'failed',
    EVENT: 'approved',
    ASSIGNMENT: 'institutional',
    EXAM: 'institutional',
    PAYMENT: 'info',
    GENERAL: 'neutral',
}

const DEFAULT_PREFS: NotificationPreferenceProps = {
    email_enabled: true,
    web_push_enabled: true,
    whatsapp_enabled: false,
    whatsapp_number: '',
    notify_grades: true,
    notify_absences: true,
    notify_occurrences: true,
    notify_agenda: true,
    notify_events: true,
}

export default function InboxPage() {
    const { data: userInfo } = useUser()
    const { data, loading, error, markAsRead, markAllAsRead, refetch } =
        useNotification()
    const { groups } = useGroups()

    const canSend =
        userInfo?.role === UserRole.PROFESSOR ||
        userInfo?.role === UserRole.STAFF ||
        userInfo?.role === UserRole.SUPERUSER
    const isStaff =
        userInfo?.role === UserRole.STAFF ||
        userInfo?.role === UserRole.SUPERUSER

    const [filter, setFilter] = useState<'all' | 'unread'>('all')

    // Broadcast form & read receipts
    const [target, setTarget] = useState('ALL_GUARDIANS')
    const [groupId, setGroupId] = useState('')
    const [broadcastType, setBroadcastType] = useState('GENERAL')
    const [broadcastTitle, setBroadcastTitle] = useState('')
    const [broadcastMessage, setBroadcastMessage] = useState('')
    const [requiresConfirmation, setRequiresConfirmation] = useState(true)
    const [sending, setSending] = useState(false)
    const [receipts, setReceipts] = useState<NotificationReadReceiptBatch[]>([])
    const [dispatchingAlerts, setDispatchingAlerts] = useState(false)

    // Channel preferences
    const [prefs, setPrefs] =
        useState<NotificationPreferenceProps>(DEFAULT_PREFS)
    const [savingPrefs, setSavingPrefs] = useState(false)

    const loadReceipts = useCallback(async () => {
        if (!canSend) return
        try {
            const res = await api.get<NotificationReadReceiptBatch[]>(
                ROUTES.NOTIFICATIONS_READ_RECEIPTS,
            )
            setReceipts(Array.isArray(res.data) ? res.data : [])
        } catch {
            setReceipts([])
        }
    }, [canSend])

    useEffect(() => {
        void loadReceipts()
    }, [loadReceipts])

    useEffect(() => {
        if (!userInfo) return
        let mounted = true
        void api
            .get<NotificationPreferenceProps>(ROUTES.NOTIFICATIONS_PREFERENCES)
            .then((res) => {
                if (mounted && res.data) setPrefs(res.data)
            })
            .catch(() => {})
        return () => {
            mounted = false
        }
    }, [userInfo])

    const unreadCount = useMemo(
        () => data.filter((n) => !n.read).length,
        [data],
    )

    const visibleNotifications = useMemo(
        () => (filter === 'unread' ? data.filter((n) => !n.read) : data),
        [data, filter],
    )

    const handleSendBroadcast = async (event: React.FormEvent) => {
        event.preventDefault()
        if (!broadcastTitle.trim() || !broadcastMessage.trim()) {
            toast.error('Preencha o título e a mensagem do comunicado.')
            return
        }
        setSending(true)
        try {
            const res = await api.post<{ sent_count: number }>(
                ROUTES.NOTIFICATIONS_SEND,
                {
                    target,
                    group_id:
                        target === 'GROUP' && groupId ? Number(groupId) : null,
                    notification_type: broadcastType,
                    title: broadcastTitle.trim(),
                    message: broadcastMessage.trim(),
                    requires_confirmation: requiresConfirmation,
                },
            )
            toast.success(
                `Comunicado enviado para ${res.data.sent_count} destinatário(s).`,
            )
            setBroadcastTitle('')
            setBroadcastMessage('')
            void loadReceipts()
            void refetch()
        } catch {
            toast.error('Não foi possível enviar o comunicado.')
        } finally {
            setSending(false)
        }
    }

    const handleSavePrefs = async () => {
        setSavingPrefs(true)
        try {
            await api.patch(ROUTES.NOTIFICATIONS_PREFERENCES, prefs)
            toast.success('Preferências de notificação atualizadas.')
        } catch {
            toast.error('Não foi possível salvar as preferências.')
        } finally {
            setSavingPrefs(false)
        }
    }

    const handleDispatchAlerts = async () => {
        setDispatchingAlerts(true)
        try {
            await api.post(ROUTES.NOTIFICATIONS_DISPATCH_ALERTS)
            toast.success('Verificação de alertas automáticos executada.')
            void refetch()
        } catch {
            toast.error('Não foi possível executar o disparo de alertas.')
        } finally {
            setDispatchingAlerts(false)
        }
    }

    if (loading) return <FullScreenLoading />
    if (error) return <FullScreenError error={error} />

    return (
        <div className="min-w-0 space-y-6">
            <PageHeader
                eyebrow="Comunicação Institucional"
                badge={unreadCount > 0 ? `${unreadCount} não lidas` : 'Em dia'}
                title="Notificações e Comunicados"
                description="Caixa de entrada, comunicados com confirmação de leitura e preferências de canais (E-mail, Web Push e WhatsApp)."
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        {isStaff && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={dispatchingAlerts}
                                onClick={() => void handleDispatchAlerts()}
                            >
                                <BellRing
                                    className="size-4"
                                    strokeWidth={1.75}
                                />
                                <span>
                                    {dispatchingAlerts
                                        ? 'Verificando...'
                                        : 'Disparar Alertas'}
                                </span>
                            </Button>
                        )}
                        {unreadCount > 0 && (
                            <Button
                                onClick={markAllAsRead}
                                variant="outline"
                                size="sm"
                            >
                                <CheckCheck
                                    className="size-4"
                                    strokeWidth={1.75}
                                />
                                <span>Marcar todas como lidas</span>
                            </Button>
                        )}
                    </div>
                }
            />

            <Tabs defaultValue="inbox" className="space-y-5">
                <TabsList>
                    <TabsTrigger value="inbox" className="gap-1.5">
                        <Inbox className="size-4" strokeWidth={1.75} />
                        <span>Caixa de Entrada ({data.length})</span>
                    </TabsTrigger>
                    {canSend && (
                        <TabsTrigger value="broadcast" className="gap-1.5">
                            <Send className="size-4" strokeWidth={1.75} />
                            <span>Comunicados & Leitura</span>
                        </TabsTrigger>
                    )}
                    <TabsTrigger value="preferences" className="gap-1.5">
                        <Settings2 className="size-4" strokeWidth={1.75} />
                        <span>Canais</span>
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="inbox" className="space-y-4">
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            size="xs"
                            variant={filter === 'all' ? 'default' : 'outline'}
                            onClick={() => setFilter('all')}
                        >
                            Todas ({data.length})
                        </Button>
                        <Button
                            type="button"
                            size="xs"
                            variant={
                                filter === 'unread' ? 'default' : 'outline'
                            }
                            onClick={() => setFilter('unread')}
                        >
                            Não lidas ({unreadCount})
                        </Button>
                    </div>

                    {visibleNotifications.length === 0 ? (
                        <Card variant="institutional">
                            <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
                                <Inbox
                                    className="size-8 text-muted-foreground/60"
                                    strokeWidth={1.5}
                                />
                                <p className="text-sm text-muted-foreground">
                                    {filter === 'unread'
                                        ? 'Nenhuma notificação pendente de leitura.'
                                        : 'Nenhuma notificação encontrada.'}
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="space-y-3">
                            {visibleNotifications.map((notification) => (
                                <Card
                                    key={notification.id}
                                    variant="default"
                                    className={
                                        !notification.read
                                            ? 'border-l-4 border-l-primary'
                                            : 'opacity-85'
                                    }
                                >
                                    <CardHeader className="pb-2">
                                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                            <div className="space-y-1.5">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <Badge
                                                        variant={
                                                            notificationTypeVariants[
                                                                notification
                                                                    .notification_type
                                                            ] || 'neutral'
                                                        }
                                                    >
                                                        {notificationTypeLabels[
                                                            notification
                                                                .notification_type
                                                        ] || 'Comunicado'}
                                                    </Badge>
                                                    {!notification.read && (
                                                        <Badge variant="institutional">
                                                            Nova
                                                        </Badge>
                                                    )}
                                                    <span className="text-xs text-muted-foreground tabular-nums">
                                                        {new Date(
                                                            notification.created_at,
                                                        ).toLocaleString(
                                                            'pt-BR',
                                                        )}
                                                    </span>
                                                    {notification.read_at && (
                                                        <span className="text-xs text-status-approved tabular-nums">
                                                            · Leitura confirmada
                                                            em{' '}
                                                            {new Date(
                                                                notification.read_at,
                                                            ).toLocaleString(
                                                                'pt-BR',
                                                            )}
                                                        </span>
                                                    )}
                                                </div>
                                                <CardTitle className="text-base">
                                                    {notification.title}
                                                </CardTitle>
                                                <CardDescription className="sr-only">
                                                    Comunicado escolar
                                                </CardDescription>
                                            </div>
                                            {!notification.read && (
                                                <Button
                                                    onClick={() =>
                                                        markAsRead(
                                                            notification.id,
                                                        )
                                                    }
                                                    variant="outline"
                                                    size="xs"
                                                >
                                                    {notification.requires_confirmation
                                                        ? 'Confirmar leitura'
                                                        : 'Marcar como lida'}
                                                </Button>
                                            )}
                                        </div>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words text-foreground/90">
                                            {notification.message}
                                        </p>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>

                {canSend && (
                    <TabsContent value="broadcast" className="space-y-5">
                        <Card variant="institutional">
                            <CardHeader>
                                <CardTitle className="text-base">
                                    Enviar Comunicado Oficial
                                </CardTitle>
                                <CardDescription>
                                    Envie comunicados para responsáveis, alunos
                                    ou turmas específicas com rastreamento de
                                    confirmação de leitura.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <form
                                    onSubmit={handleSendBroadcast}
                                    className="space-y-4"
                                >
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div className="space-y-1.5">
                                            <Label htmlFor="bc-target">
                                                Público-alvo
                                            </Label>
                                            <Select
                                                value={target}
                                                onValueChange={setTarget}
                                            >
                                                <SelectTrigger id="bc-target">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="ALL_GUARDIANS">
                                                        Todos os Responsáveis
                                                    </SelectItem>
                                                    <SelectItem value="ALL_STUDENTS">
                                                        Todos os Estudantes
                                                    </SelectItem>
                                                    <SelectItem value="GROUP">
                                                        Turma Específica
                                                    </SelectItem>
                                                    <SelectItem value="ALL">
                                                        Alunos e Responsáveis
                                                    </SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        {target === 'GROUP' && (
                                            <div className="space-y-1.5">
                                                <Label htmlFor="bc-group">
                                                    Turma
                                                </Label>
                                                <Select
                                                    value={groupId}
                                                    onValueChange={setGroupId}
                                                >
                                                    <SelectTrigger id="bc-group">
                                                        <SelectValue placeholder="Selecione" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {groups.map((g) => (
                                                            <SelectItem
                                                                key={g.id}
                                                                value={String(
                                                                    g.id,
                                                                )}
                                                            >
                                                                {g.full_name}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        )}

                                        <div className="space-y-1.5">
                                            <Label htmlFor="bc-type">
                                                Categoria
                                            </Label>
                                            <Select
                                                value={broadcastType}
                                                onValueChange={setBroadcastType}
                                            >
                                                <SelectTrigger id="bc-type">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="GENERAL">
                                                        Comunicado Geral
                                                    </SelectItem>
                                                    <SelectItem value="EXAM">
                                                        Prova / Avaliação
                                                    </SelectItem>
                                                    <SelectItem value="ASSIGNMENT">
                                                        Trabalho
                                                    </SelectItem>
                                                    <SelectItem value="EVENT">
                                                        Evento
                                                    </SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="bc-title">
                                            Assunto
                                        </Label>
                                        <Input
                                            id="bc-title"
                                            value={broadcastTitle}
                                            onChange={(e) =>
                                                setBroadcastTitle(
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Ex.: Reunião de pais — 4º Bimestre"
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="bc-msg">Mensagem</Label>
                                        <Textarea
                                            id="bc-msg"
                                            rows={3}
                                            value={broadcastMessage}
                                            onChange={(e) =>
                                                setBroadcastMessage(
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>

                                    <div className="flex items-center justify-between rounded-md border border-border/70 px-3 py-2">
                                        <Label
                                            htmlFor="bc-confirm"
                                            className="text-sm"
                                        >
                                            Exigir confirmação de leitura
                                        </Label>
                                        <Switch
                                            id="bc-confirm"
                                            checked={requiresConfirmation}
                                            onCheckedChange={
                                                setRequiresConfirmation
                                            }
                                        />
                                    </div>

                                    <Button
                                        type="submit"
                                        size="sm"
                                        disabled={sending}
                                    >
                                        <Send className="size-4" />
                                        <span>
                                            {sending
                                                ? 'Enviando...'
                                                : 'Enviar comunicado'}
                                        </span>
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>

                        <Card variant="institutional">
                            <CardHeader>
                                <CardTitle className="text-base">
                                    Confirmações de Leitura
                                </CardTitle>
                                <CardDescription>
                                    Acompanhamento de responsáveis e estudantes
                                    que já confirmaram a leitura dos comunicados
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="overflow-x-auto">
                                {receipts.length === 0 ? (
                                    <p className="py-6 text-center text-sm text-muted-foreground">
                                        Nenhum comunicado em massa enviado até o
                                        momento.
                                    </p>
                                ) : (
                                    <Table bordered>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>
                                                    Comunicado
                                                </TableHead>
                                                <TableHead className="w-40">
                                                    Enviado em
                                                </TableHead>
                                                <TableHead className="w-36 text-center">
                                                    Confirmações
                                                </TableHead>
                                                <TableHead>
                                                    Destinatários
                                                </TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {receipts.map((batch) => (
                                                <TableRow key={batch.batch_key}>
                                                    <TableCell className="font-medium">
                                                        {batch.title}
                                                    </TableCell>
                                                    <TableCell className="tabular-nums text-muted-foreground text-xs">
                                                        {new Date(
                                                            batch.created_at,
                                                        ).toLocaleString(
                                                            'pt-BR',
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-center font-semibold tabular-nums">
                                                        <span
                                                            className={
                                                                batch.read_count ===
                                                                batch.total_recipients
                                                                    ? 'text-status-approved'
                                                                    : 'text-status-recovery'
                                                            }
                                                        >
                                                            {batch.read_count}/
                                                            {
                                                                batch.total_recipients
                                                            }
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className="whitespace-normal text-xs text-muted-foreground">
                                                        {batch.recipients
                                                            .map(
                                                                (r) =>
                                                                    `${r.name} (${r.read ? 'Lido' : 'Pendente'})`,
                                                            )
                                                            .join(' · ')}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                )}

                <TabsContent value="preferences">
                    <Card variant="institutional">
                        <CardHeader>
                            <CardTitle className="text-base">
                                Preferências de Notificações Multicanal
                            </CardTitle>
                            <CardDescription>
                                Escolha quais canais e tipos de alerta deseja
                                receber.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-5">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div className="space-y-3">
                                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        Canais de Entrega
                                    </p>
                                    <div className="flex items-center justify-between rounded-md border border-border/70 px-3 py-2.5">
                                        <Label htmlFor="pref-email">
                                            E-mail
                                        </Label>
                                        <Switch
                                            id="pref-email"
                                            checked={prefs.email_enabled}
                                            onCheckedChange={(v) =>
                                                setPrefs((p) => ({
                                                    ...p,
                                                    email_enabled: v,
                                                }))
                                            }
                                        />
                                    </div>
                                    <div className="flex items-center justify-between rounded-md border border-border/70 px-3 py-2.5">
                                        <Label htmlFor="pref-push">
                                            Web Push (Navegador / PWA)
                                        </Label>
                                        <Switch
                                            id="pref-push"
                                            checked={prefs.web_push_enabled}
                                            onCheckedChange={(v) =>
                                                setPrefs((p) => ({
                                                    ...p,
                                                    web_push_enabled: v,
                                                }))
                                            }
                                        />
                                    </div>
                                    <div className="space-y-2 rounded-md border border-border/70 px-3 py-2.5">
                                        <div className="flex items-center justify-between">
                                            <Label htmlFor="pref-wa">
                                                WhatsApp
                                            </Label>
                                            <Switch
                                                id="pref-wa"
                                                checked={prefs.whatsapp_enabled}
                                                onCheckedChange={(v) =>
                                                    setPrefs((p) => ({
                                                        ...p,
                                                        whatsapp_enabled: v,
                                                    }))
                                                }
                                            />
                                        </div>
                                        {prefs.whatsapp_enabled && (
                                            <Input
                                                placeholder="(11) 99999-9999"
                                                value={prefs.whatsapp_number}
                                                onChange={(e) =>
                                                    setPrefs((p) => ({
                                                        ...p,
                                                        whatsapp_number:
                                                            e.target.value,
                                                    }))
                                                }
                                            />
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        Tipos de Alerta
                                    </p>
                                    {(
                                        [
                                            [
                                                'notify_grades',
                                                'Notas e Boletins',
                                            ],
                                            [
                                                'notify_absences',
                                                'Faltas e Frequência (> 25%)',
                                            ],
                                            [
                                                'notify_occurrences',
                                                'Advertências e Suspensões',
                                            ],
                                            [
                                                'notify_agenda',
                                                'Provas e Trabalhos na Agenda',
                                            ],
                                            [
                                                'notify_events',
                                                'Eventos Escolares',
                                            ],
                                        ] as const
                                    ).map(([key, label]) => (
                                        <div
                                            key={key}
                                            className="flex items-center justify-between rounded-md border border-border/70 px-3 py-2.5"
                                        >
                                            <Label htmlFor={`pref-${key}`}>
                                                {label}
                                            </Label>
                                            <Switch
                                                id={`pref-${key}`}
                                                checked={prefs[key]}
                                                onCheckedChange={(v) =>
                                                    setPrefs((p) => ({
                                                        ...p,
                                                        [key]: v,
                                                    }))
                                                }
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <Button
                                type="button"
                                size="sm"
                                disabled={savingPrefs}
                                onClick={() => void handleSavePrefs()}
                            >
                                {savingPrefs
                                    ? 'Salvando...'
                                    : 'Salvar preferências'}
                            </Button>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
