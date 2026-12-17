'use client'

import { CheckCheck, Inbox } from 'lucide-react'
import { useMemo, useState } from 'react'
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useNotification } from '@/hooks/useNotification'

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

export default function InboxPage() {
    const { data, loading, error, markAsRead, markAllAsRead } =
        useNotification()
    const [tab, setTab] = useState<'all' | 'unread'>('all')

    const unreadCount = useMemo(
        () => data.filter((n) => !n.read).length,
        [data],
    )

    const visibleNotifications = useMemo(
        () => (tab === 'unread' ? data.filter((n) => !n.read) : data),
        [data, tab],
    )

    if (loading) return <FullScreenLoading />
    if (error) return <FullScreenError error={error} />

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Comunicação Institucional"
                badge={unreadCount > 0 ? `${unreadCount} não lidas` : 'Em dia'}
                title="Caixa de Entrada"
                description={
                    unreadCount > 0
                        ? `Você possui ${unreadCount} notificação${unreadCount > 1 ? 'ões' : ''} pendente${unreadCount > 1 ? 's' : ''} de leitura.`
                        : 'Todas as notificações oficiais foram lidas.'
                }
                actions={
                    unreadCount > 0 ? (
                        <Button
                            onClick={markAllAsRead}
                            variant="outline"
                            size="sm"
                        >
                            <CheckCheck className="size-4" strokeWidth={1.75} />
                            <span>Marcar todas como lidas</span>
                        </Button>
                    ) : undefined
                }
            />

            <Tabs
                value={tab}
                onValueChange={(value) => setTab(value as 'all' | 'unread')}
            >
                <TabsList>
                    <TabsTrigger value="all">Todas ({data.length})</TabsTrigger>
                    <TabsTrigger value="unread">
                        Não lidas ({unreadCount})
                    </TabsTrigger>
                </TabsList>
            </Tabs>

            {visibleNotifications.length === 0 ? (
                <Card variant="institutional">
                    <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
                        <Inbox
                            className="size-8 text-muted-foreground/60"
                            strokeWidth={1.5}
                        />
                        <p className="text-sm text-muted-foreground">
                            {tab === 'unread'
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
                                    : 'opacity-80'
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
                                                ).toLocaleString('pt-BR')}
                                            </span>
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
                                                markAsRead(notification.id)
                                            }
                                            variant="ghost"
                                            size="xs"
                                        >
                                            Marcar como lida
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
        </div>
    )
}
