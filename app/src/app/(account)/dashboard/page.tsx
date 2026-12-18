'use client'

import { CalendarDays } from 'lucide-react'
import Link from 'next/link'
import { FullScreenError } from '@/components/FullScreenError'
import { FullScreenLoading } from '@/components/FullScreenLoading'
import { Header1 } from '@/components/Header1'
import { Paragraph } from '@/components/Paragraph'
import { RolePanelCards } from '@/components/RolePanelCards'
import {
    DashboardActivityFeed,
    DashboardSummaryBar,
} from '@/components/school/DashboardInsights'
import { Button } from '@/components/ui/button'
import { NAVIGATION } from '@/config'
import { useAgenda } from '@/hooks/useAgenda'
import { useEvent } from '@/hooks/useEvent'
import { useNotification } from '@/hooks/useNotification'
import { useResources } from '@/hooks/useResource'
import { useUser } from '@/hooks/useUser'
import { UserRole } from '@/types/user'

export default function DashboardPage() {
    const { data: userInfo, loading, error } = useUser()
    const isAuthenticated = Boolean(userInfo)
    const isGuardian = userInfo?.role === UserRole.GUARDIAN

    const { data: agendaItems } = useAgenda(isAuthenticated)
    const { data: events } = useEvent(isAuthenticated)
    const { data: notifications } = useNotification(isAuthenticated)
    const { resources } = useResources(isAuthenticated && !isGuardian)

    if (loading) return <FullScreenLoading />
    if (error || !userInfo)
        return (
            <FullScreenError
                error={error || 'Nenhuma informação encontrada.'}
            />
        )

    const displayName = userInfo.profile_details?.full_name || userInfo.name

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 border-b border-border/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-1">
                    <Header1
                        text="Dashboard"
                        className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl"
                    />
                    <Paragraph
                        text={`Bem-vindo(a), ${displayName}`}
                        className="mt-0 text-sm text-muted-foreground [&:not(:first-child)]:mt-0"
                    />
                </div>
                <Button asChild variant="outline" size="sm">
                    <Link href={NAVIGATION.EVENTS}>
                        <CalendarDays className="size-4" strokeWidth={1.75} />
                        <span>Calendário Escolar</span>
                    </Link>
                </Button>
            </div>

            <DashboardSummaryBar
                userInfo={userInfo}
                agendaItems={agendaItems}
                events={events}
                notifications={notifications}
                resources={resources}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                    <RolePanelCards />
                </div>
                <div className="lg:col-span-5">
                    <DashboardActivityFeed
                        agendaItems={agendaItems}
                        events={events}
                        notifications={notifications}
                    />
                </div>
            </div>
        </div>
    )
}
