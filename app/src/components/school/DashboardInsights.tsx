'use client'

import {
    Bell,
    Calendar,
    ClipboardList,
    FileText,
    Package,
    TrendingUp,
} from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { KpiCard } from '@/components/school/KpiCard'
import { OfficialDocumentSheet } from '@/components/school/OfficialDocumentSheet'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import {
    type ChartConfig,
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
} from '@/components/ui/chart'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'
import { NAVIGATION } from '@/config'
import { useAgenda } from '@/hooks/useAgenda'
import { useEvent } from '@/hooks/useEvent'
import { useNotification } from '@/hooks/useNotification'
import { useResources } from '@/hooks/useResource'
import { getRoleLabel, SCHOOL_INFO } from '@/lib/school'
import { ResourceStatus } from '@/types/resources'
import { type UserProps, UserRole } from '@/types/user'

const chartConfig = {
    total: {
        label: 'Registros',
        color: 'var(--chart-1)',
    },
} satisfies ChartConfig

interface DashboardInsightsProps {
    userInfo: UserProps
}

export function DashboardInsights({ userInfo }: DashboardInsightsProps) {
    const { data: agendaItems = [] } = useAgenda()
    const { data: events = [] } = useEvent()
    const { data: notifications = [] } = useNotification()
    const { resources = [] } = useResources()
    const [docOpen, setDocOpen] = useState(false)

    const unreadNotifications = notifications.filter((n) => !n.read).length
    const availableResources = resources.filter(
        (r) => r.status === ResourceStatus.AVAILABLE,
    ).length
    const resourceAvailabilityPct =
        resources.length > 0
            ? Math.round((availableResources / resources.length) * 100)
            : 100

    const overviewChartData = [
        { category: 'Atividades', total: agendaItems.length },
        { category: 'Eventos', total: events.length },
        { category: 'Avisos', total: notifications.length },
        {
            category: 'Recursos',
            total: userInfo.role === UserRole.GUARDIAN ? 0 : availableResources,
        },
    ].filter((item) =>
        userInfo.role === UserRole.GUARDIAN
            ? item.category !== 'Recursos'
            : true,
    )

    const upcomingAgenda = agendaItems.slice(0, 4)
    const upcomingEvents = events.slice(0, 3)

    const displayName = userInfo.profile_details?.full_name || userInfo.name
    const roleLabel = getRoleLabel(userInfo.role)

    return (
        <div className="space-y-6">
            {/* Faixa Executiva de KPIs */}
            <section
                aria-label="Indicadores acadêmicos"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
                <KpiCard
                    label="Atividades na Agenda"
                    value={agendaItems.length}
                    badge={agendaItems.length > 0 ? 'Em pauta' : 'Em dia'}
                    tone={agendaItems.length > 0 ? 'info' : 'approved'}
                    icon={ClipboardList}
                    hint="Avaliações, trabalhos e entregas cadastradas no bimestre."
                />
                <KpiCard
                    label="Eventos Escolares"
                    value={events.length}
                    badge={SCHOOL_INFO.currentTerm}
                    tone="neutral"
                    icon={Calendar}
                    hint={`Calendário institucional do Ano Letivo ${SCHOOL_INFO.academicYear}.`}
                />
                <KpiCard
                    label="Notificações não lidas"
                    value={unreadNotifications}
                    badge={unreadNotifications > 0 ? 'Atenção' : 'Tudo lido'}
                    tone={unreadNotifications > 0 ? 'recovery' : 'approved'}
                    icon={Bell}
                    hint={`${notifications.length} comunicados no histórico da caixa de entrada.`}
                />
                <KpiCard
                    label={
                        userInfo.role === UserRole.GUARDIAN
                            ? 'Situação Cadastral'
                            : 'Recursos Disponíveis'
                    }
                    value={
                        userInfo.role === UserRole.GUARDIAN
                            ? userInfo.is_active
                                ? 'Ativo'
                                : 'Inativo'
                            : `${availableResources}/${resources.length}`
                    }
                    badge={
                        userInfo.role === UserRole.GUARDIAN
                            ? roleLabel
                            : `${resourceAvailabilityPct}%`
                    }
                    tone={
                        userInfo.role === UserRole.GUARDIAN
                            ? userInfo.is_active
                                ? 'approved'
                                : 'failed'
                            : resourceAvailabilityPct >= 70
                              ? 'approved'
                              : 'recovery'
                    }
                    progress={
                        userInfo.role === UserRole.GUARDIAN
                            ? undefined
                            : resourceAvailabilityPct
                    }
                    icon={Package}
                    hint={
                        userInfo.role === UserRole.GUARDIAN
                            ? 'Vínculo familiar regular junto à secretaria escolar.'
                            : 'Acervo e equipamentos prontos para uso acadêmico.'
                    }
                />
            </section>

            {/* Painel Analítico + Agenda Rápida */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Card variant="institutional" className="lg:col-span-2">
                    <CardHeader className="flex flex-row items-center justify-between gap-2">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <TrendingUp
                                    className="size-4 text-primary"
                                    strokeWidth={1.75}
                                />
                                Panorama da Secretaria Escolar
                            </CardTitle>
                            <CardDescription>
                                Distribuição atual de registros ativos no portal
                            </CardDescription>
                        </div>
                        <Dialog open={docOpen} onOpenChange={setDocOpen}>
                            <DialogTrigger asChild>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                >
                                    <FileText
                                        className="size-3.5"
                                        strokeWidth={1.75}
                                    />
                                    <span>Declaração</span>
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                                <DialogHeader className="sr-only">
                                    <DialogTitle>
                                        Comprovante Institucional de Vínculo
                                    </DialogTitle>
                                </DialogHeader>
                                <OfficialDocumentSheet
                                    title="Comprovante de Vínculo Escolar"
                                    subtitle="Documento emitido eletronicamente pelo Portal da Secretaria"
                                    documentCode={`SEC-${SCHOOL_INFO.academicYear}-${String(userInfo.id).padStart(5, '0')}`}
                                    metadata={[
                                        { label: 'Nome', value: displayName },
                                        { label: 'Perfil', value: roleLabel },
                                        {
                                            label: 'E-mail',
                                            value: userInfo.email,
                                        },
                                        {
                                            label: 'Ano Letivo',
                                            value: `${SCHOOL_INFO.academicYear} · ${SCHOOL_INFO.currentTerm}`,
                                        },
                                        {
                                            label: 'Situação',
                                            value: userInfo.is_active
                                                ? 'Regular / Ativo'
                                                : 'Inativo',
                                        },
                                    ]}
                                >
                                    <p className="text-sm leading-relaxed text-foreground">
                                        Declaramos, para os devidos fins, que{' '}
                                        <strong>{displayName}</strong> possui
                                        vínculo ativo na categoria{' '}
                                        <strong>{roleLabel}</strong> junto ao{' '}
                                        <strong>{SCHOOL_INFO.name}</strong> no
                                        ano letivo de{' '}
                                        <strong>
                                            {SCHOOL_INFO.academicYear}
                                        </strong>
                                        , com acesso regular aos serviços
                                        digitais da {SCHOOL_INFO.shortName}.
                                    </p>
                                </OfficialDocumentSheet>
                            </DialogContent>
                        </Dialog>
                    </CardHeader>
                    <CardContent>
                        <ChartContainer
                            config={chartConfig}
                            className="h-[220px] w-full"
                        >
                            <BarChart
                                data={overviewChartData}
                                margin={{
                                    top: 8,
                                    right: 12,
                                    left: -16,
                                    bottom: 0,
                                }}
                            >
                                <CartesianGrid
                                    vertical={false}
                                    strokeDasharray="3 3"
                                />
                                <XAxis
                                    dataKey="category"
                                    tickLine={false}
                                    axisLine={false}
                                    tickMargin={8}
                                />
                                <YAxis
                                    allowDecimals={false}
                                    tickLine={false}
                                    axisLine={false}
                                />
                                <ChartTooltip
                                    cursor={false}
                                    content={<ChartTooltipContent />}
                                />
                                <Bar
                                    dataKey="total"
                                    fill="var(--color-total)"
                                    radius={[4, 4, 0, 0]}
                                    maxBarSize={48}
                                />
                            </BarChart>
                        </ChartContainer>
                    </CardContent>
                </Card>

                <Card variant="institutional">
                    <CardHeader className="flex flex-row items-center justify-between gap-2">
                        <div>
                            <CardTitle className="text-base">
                                Próximos Compromissos
                            </CardTitle>
                            <CardDescription>
                                Agenda pedagógica e eventos
                            </CardDescription>
                        </div>
                        <Button asChild variant="ghost" size="xs">
                            <Link href={NAVIGATION.EVENTS}>Ver calendário</Link>
                        </Button>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {upcomingAgenda.length === 0 &&
                        upcomingEvents.length === 0 ? (
                            <p className="py-6 text-center text-sm text-muted-foreground">
                                Nenhum evento ou atividade pendente no momento.
                            </p>
                        ) : (
                            <ul className="space-y-2.5">
                                {upcomingEvents.map((event) => (
                                    <li
                                        key={`ev-${event.id}`}
                                        className="rounded-md border border-border/75 bg-muted/20 p-2.5"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="truncate text-sm font-medium text-foreground">
                                                {event.title}
                                            </span>
                                            <Badge variant="institutional">
                                                Evento
                                            </Badge>
                                        </div>
                                        <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                                            {event.start_date}
                                            {event.location
                                                ? ` · ${event.location}`
                                                : ''}
                                        </p>
                                    </li>
                                ))}
                                {upcomingAgenda.slice(0, 2).map((item) => (
                                    <li
                                        key={`ag-${item.id}`}
                                        className="rounded-md border border-border/75 bg-muted/20 p-2.5"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="truncate text-sm font-medium text-foreground">
                                                {item.title}
                                            </span>
                                            <Badge variant="approved">
                                                Atividade
                                            </Badge>
                                        </div>
                                        <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                                            {item.date}
                                            {item.subject_details?.short_name
                                                ? ` · ${item.subject_details.short_name}`
                                                : ''}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            </section>
        </div>
    )
}
