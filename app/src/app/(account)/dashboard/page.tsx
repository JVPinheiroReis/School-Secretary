'use client'

import { CalendarDays } from 'lucide-react'
import Link from 'next/link'
import { FullScreenError } from '@/components/FullScreenError'
import { FullScreenLoading } from '@/components/FullScreenLoading'
import { Header1 } from '@/components/Header1'
import { Paragraph } from '@/components/Paragraph'
import { RolePanelCards } from '@/components/RolePanelCards'
import { DashboardInsights } from '@/components/school/DashboardInsights'
import { UserInfoCard } from '@/components/UserInfoCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { NAVIGATION } from '@/config'
import { useUser } from '@/hooks/useUser'
import { getRoleLabel, SCHOOL_INFO } from '@/lib/school'

export default function DashboardPage() {
    const { data: userInfo, loading, error } = useUser()

    if (loading) return <FullScreenLoading />
    if (error || !userInfo)
        return (
            <FullScreenError
                error={error || 'Nenhuma informação encontrada.'}
            />
        )

    const displayName = userInfo.profile_details?.full_name || userInfo.name
    const roleLabel = getRoleLabel(userInfo.role)

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="institutional">{roleLabel}</Badge>
                        <span className="text-xs text-muted-foreground">
                            {SCHOOL_INFO.name} · Ano Letivo{' '}
                            {SCHOOL_INFO.academicYear} (
                            {SCHOOL_INFO.currentTerm})
                        </span>
                    </div>
                    <Header1
                        text="Dashboard"
                        className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl"
                    />
                    <Paragraph
                        text={`Bem-vindo(a), ${displayName}`}
                        className="text-base text-muted-foreground"
                    />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Button asChild variant="outline" size="sm">
                        <Link href={NAVIGATION.EVENTS}>
                            <CalendarDays
                                className="size-4"
                                strokeWidth={1.75}
                            />
                            <span>Calendário Escolar</span>
                        </Link>
                    </Button>
                </div>
            </div>

            <DashboardInsights userInfo={userInfo} />

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="xl:col-span-7">
                    <UserInfoCard data={userInfo} />
                </div>
                <div className="xl:col-span-5">
                    <RolePanelCards />
                </div>
            </div>
        </div>
    )
}
