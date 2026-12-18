'use client'

import {
    Bell,
    Calendar,
    ChevronRight,
    ClipboardList,
    Package,
    UserCheck,
} from 'lucide-react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { NAVIGATION } from '@/config'
import { useAgenda } from '@/hooks/useAgenda'
import { useEvent } from '@/hooks/useEvent'
import { useNotification } from '@/hooks/useNotification'
import { useResources } from '@/hooks/useResource'
import { formatDateBr } from '@/lib/formatters'
import type { AgendaItemProps } from '@/types/agendaItem'
import type { EventProps } from '@/types/event'
import type { NotificationProps } from '@/types/notification'
import { type ResourceProps, ResourceStatus } from '@/types/resources'
import { type UserProps, UserRole } from '@/types/user'

interface DashboardSummaryBarProps {
    userInfo: UserProps
    agendaItems?: AgendaItemProps[]
    events?: EventProps[]
    notifications?: NotificationProps[]
    resources?: ResourceProps[]
}

export function DashboardSummaryBar({
    userInfo,
    agendaItems: agendaItemsProp,
    events: eventsProp,
    notifications: notificationsProp,
    resources: resourcesProp,
}: DashboardSummaryBarProps) {
    const isGuardian = userInfo.role === UserRole.GUARDIAN
    const hasPreloaded =
        agendaItemsProp !== undefined &&
        eventsProp !== undefined &&
        notificationsProp !== undefined &&
        (isGuardian || resourcesProp !== undefined)

    const { data: fetchedAgenda = [] } = useAgenda(
        agendaItemsProp === undefined,
    )
    const { data: fetchedEvents = [] } = useEvent(eventsProp === undefined)
    const { data: fetchedNotifications = [] } = useNotification(
        notificationsProp === undefined,
    )
    const { resources: fetchedResources = [] } = useResources(
        !isGuardian && !hasPreloaded,
    )

    const agendaItems = agendaItemsProp ?? fetchedAgenda
    const events = eventsProp ?? fetchedEvents
    const notifications = notificationsProp ?? fetchedNotifications
    const resources = resourcesProp ?? fetchedResources

    const unreadCount = notifications.filter((n) => !n.read).length
    const availableResources = resources.filter(
        (r) => r.status === ResourceStatus.AVAILABLE,
    ).length
    const isActive = userInfo.is_active !== false

    const metrics = [
        {
            label: 'Atividades',
            value: String(agendaItems.length),
            sublabel:
                agendaItems.length === 0
                    ? 'Nenhuma pendente'
                    : agendaItems.length === 1
                      ? '1 na agenda'
                      : `${agendaItems.length} na agenda`,
            href: NAVIGATION.AGENDA,
            icon: ClipboardList,
        },
        {
            label: 'Eventos',
            value: String(events.length),
            sublabel:
                events.length === 0
                    ? 'Sem eventos programados'
                    : events.length === 1
                      ? '1 evento agendado'
                      : `${events.length} eventos agendados`,
            href: NAVIGATION.EVENTS,
            icon: Calendar,
        },
        {
            label: 'Notificações',
            value: String(unreadCount),
            sublabel:
                unreadCount === 0
                    ? 'Todas lidas'
                    : unreadCount === 1
                      ? '1 não lida'
                      : `${unreadCount} não lidas`,
            href: NAVIGATION.INBOX,
            icon: Bell,
        },
        isGuardian
            ? {
                  label: 'Cadastro',
                  value: isActive ? 'Ativo' : 'Inativo',
                  sublabel: 'Vínculo regular',
                  href: NAVIGATION.PROFILE,
                  icon: UserCheck,
              }
            : {
                  label: 'Recursos',
                  value:
                      resources.length > 0
                          ? `${availableResources}/${resources.length}`
                          : '0',
                  sublabel:
                      resources.length === 0
                          ? 'Nenhum cadastrado'
                          : 'Disponíveis para uso',
                  href: NAVIGATION.RESOURCES,
                  icon: Package,
              },
    ]

    return (
        <section
            aria-label="Resumo rápido"
            className="grid grid-cols-2 divide-y divide-border/70 overflow-hidden rounded-lg border border-border bg-card shadow-2xs sm:divide-y-0 lg:grid-cols-4 lg:divide-x"
        >
            {metrics.map((metric) => (
                <Link
                    key={metric.label}
                    href={metric.href}
                    className="group flex flex-col justify-between gap-2 px-5 py-4 transition-colors hover:bg-muted/35"
                >
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground">
                            {metric.label}
                        </span>
                        <metric.icon
                            className="size-4 text-muted-foreground/75 transition-colors group-hover:text-primary"
                            strokeWidth={1.75}
                        />
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                        <span className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                            {metric.value}
                        </span>
                        <span className="truncate text-xs text-muted-foreground">
                            {metric.sublabel}
                        </span>
                    </div>
                </Link>
            ))}
        </section>
    )
}

interface DashboardActivityFeedProps {
    agendaItems?: AgendaItemProps[]
    events?: EventProps[]
    notifications?: NotificationProps[]
}

export function DashboardActivityFeed({
    agendaItems: agendaItemsProp,
    events: eventsProp,
    notifications: notificationsProp,
}: DashboardActivityFeedProps = {}) {
    const { data: fetchedAgenda = [] } = useAgenda(
        agendaItemsProp === undefined,
    )
    const { data: fetchedEvents = [] } = useEvent(eventsProp === undefined)
    const { data: fetchedNotifications = [] } = useNotification(
        notificationsProp === undefined,
    )

    const agendaItems = agendaItemsProp ?? fetchedAgenda
    const events = eventsProp ?? fetchedEvents
    const notifications = notificationsProp ?? fetchedNotifications

    const upcomingItems = [
        ...events.slice(0, 3).map((ev) => ({
            id: `ev-${ev.id}`,
            title: ev.title,
            date: formatDateBr(ev.start_date) || ev.start_date,
            meta: ev.location || 'Evento escolar',
            kind: 'Evento',
        })),
        ...agendaItems.slice(0, 3).map((item) => ({
            id: `ag-${item.id}`,
            title: item.title,
            date: formatDateBr(item.date) || item.date,
            meta: item.subject_details?.full_name || 'Atividade',
            kind: 'Atividade',
        })),
    ].slice(0, 5)

    const recentNotifications = notifications.slice(0, 4)

    return (
        <div className="space-y-6">
            <Card variant="institutional">
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                    <CardTitle className="font-serif text-base">
                        Próximos Compromissos
                    </CardTitle>
                    <Link
                        href={NAVIGATION.EVENTS}
                        className="inline-flex items-center gap-0.5 text-xs font-medium text-primary hover:underline"
                    >
                        <span>Ver calendário</span>
                        <ChevronRight className="size-3.5" />
                    </Link>
                </CardHeader>
                <CardContent>
                    {upcomingItems.length === 0 ? (
                        <p className="py-6 text-center text-sm text-muted-foreground">
                            Nenhum evento ou atividade programada no momento.
                        </p>
                    ) : (
                        <ul className="divide-y divide-border/70">
                            {upcomingItems.map((item) => (
                                <li
                                    key={item.id}
                                    className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                                >
                                    <div className="min-w-0 space-y-0.5">
                                        <p className="truncate text-sm font-medium text-foreground">
                                            {item.title}
                                        </p>
                                        <p className="truncate text-xs text-muted-foreground">
                                            {item.kind} · {item.meta}
                                        </p>
                                    </div>
                                    <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
                                        {item.date}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>

            <Card variant="institutional">
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                    <CardTitle className="font-serif text-base">
                        Comunicados Recentes
                    </CardTitle>
                    <Link
                        href={NAVIGATION.INBOX}
                        className="inline-flex items-center gap-0.5 text-xs font-medium text-primary hover:underline"
                    >
                        <span>Caixa de entrada</span>
                        <ChevronRight className="size-3.5" />
                    </Link>
                </CardHeader>
                <CardContent>
                    {recentNotifications.length === 0 ? (
                        <p className="py-6 text-center text-sm text-muted-foreground">
                            Nenhum comunicado recente na caixa de entrada.
                        </p>
                    ) : (
                        <ul className="divide-y divide-border/70">
                            {recentNotifications.map((notification) => (
                                <li
                                    key={notification.id}
                                    className="space-y-1 py-3 first:pt-0 last:pb-0"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="flex min-w-0 items-center gap-2 text-sm font-medium text-foreground">
                                            {!notification.read && (
                                                <span
                                                    aria-hidden="true"
                                                    className="size-1.5 shrink-0 rounded-full bg-primary"
                                                />
                                            )}
                                            <span className="truncate">
                                                {notification.title}
                                            </span>
                                        </p>
                                        <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                                            {new Date(
                                                notification.created_at,
                                            ).toLocaleDateString('pt-BR')}
                                        </span>
                                    </div>
                                    <p className="line-clamp-1 text-xs text-muted-foreground">
                                        {notification.message}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
