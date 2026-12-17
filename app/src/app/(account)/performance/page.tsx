'use client'

import {
    AlertTriangle,
    BarChart3,
    ExternalLink,
    FileSpreadsheet,
    TrendingUp,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import {
    Bar,
    BarChart,
    CartesianGrid,
    ReferenceLine,
    ResponsiveContainer,
    Scatter,
    ScatterChart,
    Tooltip,
    XAxis,
    YAxis,
    ZAxis,
} from 'recharts'
import { FullScreenError } from '@/components/FullScreenError'
import { FullScreenLoading } from '@/components/FullScreenLoading'
import { EfficiencyTabPanel } from '@/components/performance/EfficiencyTabPanel'
import { PageHeader } from '@/components/school/PageHeader'
import { Button } from '@/components/ui/button'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { NAVIGATION } from '@/config'
import {
    useGroupPerformanceReport,
    useStudentsNeedingAttention,
} from '@/hooks/useAcademicReports'
import { useGroups } from '@/hooks/useGroup'
import { useAbsenceReport } from '@/hooks/usePresences'
import { useUser } from '@/hooks/useUser'
import type { AttentionReason } from '@/types/academicReport'
import { UserRole } from '@/types/user'

const ALLOWED_ROLES: UserRole[] = [
    UserRole.PROFESSOR,
    UserRole.STAFF,
    UserRole.SUPERUSER,
]

const REASON_LABELS: Record<AttentionReason, string> = {
    HIGH_ABSENCE_RATE: 'Faltas acima de 25%',
    LOW_GRADES: 'Média abaixo de 6,0',
    OVERDUE_PAYMENT: 'Mensalidade em atraso',
}

function getPriorityInfo(priority: string) {
    if (priority === 'HIGH') {
        return { label: 'Alta', className: 'text-status-failed' }
    }
    if (priority === 'MEDIUM') {
        return { label: 'Média', className: 'text-status-recovery' }
    }
    return { label: 'Baixa', className: 'text-muted-foreground' }
}

function formatAttentionDetails(reason: AttentionReason, raw: string): string {
    const numMatch = raw.match(/[\d.]+/)
    if (reason === 'HIGH_ABSENCE_RATE' && numMatch) {
        return `Taxa de faltas em ${Number(numMatch[0]).toFixed(1)}%`
    }
    if (reason === 'LOW_GRADES' && numMatch) {
        return `Média geral em ${Number(numMatch[0]).toFixed(1)}`
    }
    return raw
}

export default function PerformancePage() {
    const { data: userInfo, loading: loadingUser } = useUser()
    const canViewAnalytics = Boolean(
        userInfo?.role && ALLOWED_ROLES.includes(userInfo.role),
    )

    const { groups, loading: loadingGroups, error: errorGroups } = useGroups()
    const [selectedGroupId, setSelectedGroupId] = useState<string>('')
    const [absenceFilter, setAbsenceFilter] = useState<'all' | 'critical'>(
        'all',
    )

    useEffect(() => {
        if (!selectedGroupId && groups.length > 0) {
            setSelectedGroupId(String(groups[0].id))
        }
    }, [groups, selectedGroupId])

    const groupIdNum =
        canViewAnalytics && selectedGroupId ? Number(selectedGroupId) : null

    const {
        data: performanceReport,
        loading: loadingReport,
        error: errorReport,
    } = useGroupPerformanceReport(groupIdNum)
    const {
        data: attentionList,
        loading: loadingAttention,
        error: errorAttention,
    } = useStudentsNeedingAttention(canViewAnalytics)
    const {
        data: absenceReport,
        loading: loadingAbsence,
        error: errorAbsence,
    } = useAbsenceReport(canViewAnalytics)

    const subjectChartData = useMemo(() => {
        if (!performanceReport) return []
        return performanceReport.subjects_performance
            .filter((item) => item.average_grade !== null)
            .map((item) => ({
                subject: item.subject,
                average: Number(item.average_grade?.toFixed(2)),
                evaluated: item.students_evaluated,
            }))
    }, [performanceReport])

    const correlationData = useMemo(() => {
        const list = performanceReport?.students_performance ?? []
        return list
            .filter(
                (s) =>
                    typeof s.attendance_rate === 'number' &&
                    typeof s.average_grade === 'number',
            )
            .map((s) => ({
                student_id: s.student_id,
                student_name: s.student_name,
                attendance_rate: Number(s.attendance_rate?.toFixed(1)),
                average_grade: Number(s.average_grade?.toFixed(2)),
            }))
    }, [performanceReport])

    const groupOverallAverage = useMemo(() => {
        if (subjectChartData.length === 0) return null
        const sum = subjectChartData.reduce((acc, s) => acc + s.average, 0)
        return sum / subjectChartData.length
    }, [subjectChartData])

    const filteredAbsenceReport = useMemo(() => {
        if (absenceFilter === 'critical') {
            return absenceReport.filter((item) => item.needs_notification)
        }
        return absenceReport
    }, [absenceReport, absenceFilter])

    const criticalAbsencesCount = useMemo(
        () => absenceReport.filter((item) => item.needs_notification).length,
        [absenceReport],
    )

    if (
        loadingUser ||
        (canViewAnalytics &&
            (loadingGroups || loadingAttention || loadingAbsence))
    ) {
        return <FullScreenLoading />
    }

    if (!canViewAnalytics) {
        return (
            <div className="space-y-6">
                <PageHeader
                    title="Desempenho e Alertas"
                    description="Painel restrito a professores, secretaria e direção."
                />
                <Card variant="institutional">
                    <CardContent className="flex flex-col items-start gap-4 py-8">
                        <p className="text-sm text-muted-foreground">
                            Os relatórios analíticos por turma e os alertas
                            pedagógicos são visíveis apenas para docentes e
                            equipe gestora.
                        </p>
                        <Button asChild size="sm">
                            <Link href={NAVIGATION.ACADEMIC_RECORD}>
                                Consultar Meu Histórico Acadêmico
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        )
    }

    const loadError = errorGroups || errorAttention || errorAbsence
    if (loadError) {
        return <FullScreenError error={loadError} />
    }

    const attendanceRateLabel = performanceReport
        ? `${(100 - performanceReport.attendance.overall_absence_rate).toFixed(1)}%`
        : '—'

    return (
        <div className="min-w-0 space-y-6">
            <PageHeader
                title="Desempenho e Alertas"
                description="Análise de rendimento por turma, correlação entre frequência e notas e monitoramento de faltas excessivas."
                actions={
                    <Button asChild variant="outline" size="sm">
                        <Link href={NAVIGATION.DIARY}>
                            Abrir Diário de Classe
                        </Link>
                    </Button>
                }
            />

            <Tabs defaultValue="group" className="space-y-5">
                <TabsList>
                    <TabsTrigger value="group" className="gap-1.5">
                        <BarChart3 className="size-4" strokeWidth={1.75} />
                        <span>Desempenho por Turma</span>
                    </TabsTrigger>
                    <TabsTrigger value="alerts" className="gap-1.5">
                        <AlertTriangle className="size-4" strokeWidth={1.75} />
                        <span>
                            Atenção e Faltas (
                            {attentionList.length + criticalAbsencesCount > 0
                                ? Math.max(
                                      attentionList.length,
                                      criticalAbsencesCount,
                                  )
                                : 0}
                            )
                        </span>
                    </TabsTrigger>
                    <TabsTrigger value="efficiency" className="gap-1.5">
                        <FileSpreadsheet
                            className="size-4"
                            strokeWidth={1.75}
                        />
                        <span>Eficiência e Exportação</span>
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="group" className="space-y-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                        <div className="w-full space-y-1.5 sm:max-w-xs">
                            <Label htmlFor="performance-group-select">
                                Turma analisada
                            </Label>
                            <Select
                                value={selectedGroupId}
                                onValueChange={setSelectedGroupId}
                            >
                                <SelectTrigger id="performance-group-select">
                                    <SelectValue placeholder="Selecione uma turma" />
                                </SelectTrigger>
                                <SelectContent>
                                    {groups.map((group) => (
                                        <SelectItem
                                            key={group.id}
                                            value={String(group.id)}
                                        >
                                            {group.full_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {errorReport ? (
                        <Card variant="institutional">
                            <CardContent className="py-8 text-sm text-destructive">
                                {errorReport}
                            </CardContent>
                        </Card>
                    ) : loadingReport || !performanceReport ? (
                        <Card variant="institutional">
                            <CardContent className="py-8 text-sm text-muted-foreground">
                                {groups.length === 0
                                    ? 'Nenhuma turma cadastrada.'
                                    : 'Carregando relatório da turma...'}
                            </CardContent>
                        </Card>
                    ) : (
                        <>
                            {/* Unified calm summary strip */}
                            <div className="grid grid-cols-2 divide-y rounded-lg border bg-card sm:divide-x sm:divide-y-0 lg:grid-cols-4">
                                <div className="px-5 py-4">
                                    <p className="text-xs font-medium text-muted-foreground">
                                        Média Geral da Turma
                                    </p>
                                    <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-foreground">
                                        {groupOverallAverage !== null
                                            ? groupOverallAverage.toFixed(1)
                                            : '—'}
                                    </p>
                                </div>
                                <div className="px-5 py-4">
                                    <p className="text-xs font-medium text-muted-foreground">
                                        Frequência Média
                                    </p>
                                    <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-foreground">
                                        {attendanceRateLabel}
                                    </p>
                                </div>
                                <div className="px-5 py-4">
                                    <p className="text-xs font-medium text-muted-foreground">
                                        Estudantes na Turma
                                    </p>
                                    <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-foreground">
                                        {performanceReport.total_students}
                                    </p>
                                </div>
                                <div className="px-5 py-4">
                                    <p className="text-xs font-medium text-muted-foreground">
                                        Alerta de Faltas (&gt; 25%)
                                    </p>
                                    <p
                                        className={`mt-1 font-serif text-2xl font-semibold tabular-nums ${
                                            performanceReport.attendance
                                                .students_with_high_absences
                                                .length > 0
                                                ? 'text-status-failed'
                                                : 'text-status-approved'
                                        }`}
                                    >
                                        {
                                            performanceReport.attendance
                                                .students_with_high_absences
                                                .length
                                        }
                                    </p>
                                </div>
                            </div>

                            {/* Charts row */}
                            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                                <Card variant="institutional">
                                    <CardHeader>
                                        <CardTitle className="text-base">
                                            Média por Disciplina
                                        </CardTitle>
                                        <CardDescription>
                                            Desempenho consolidado da turma com
                                            linha de referência em 7,0
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        {subjectChartData.length === 0 ? (
                                            <p className="py-12 text-center text-sm text-muted-foreground">
                                                Sem notas lançadas para esta
                                                turma.
                                            </p>
                                        ) : (
                                            <div className="h-64 w-full">
                                                <ResponsiveContainer
                                                    width="100%"
                                                    height="100%"
                                                >
                                                    <BarChart
                                                        data={subjectChartData}
                                                        margin={{
                                                            top: 12,
                                                            right: 16,
                                                            left: -12,
                                                            bottom: 4,
                                                        }}
                                                    >
                                                        <CartesianGrid
                                                            strokeDasharray="3 3"
                                                            className="stroke-border"
                                                        />
                                                        <XAxis
                                                            dataKey="subject"
                                                            tick={{
                                                                fontSize: 12,
                                                            }}
                                                        />
                                                        <YAxis
                                                            domain={[0, 10]}
                                                            tick={{
                                                                fontSize: 12,
                                                            }}
                                                        />
                                                        <Tooltip
                                                            formatter={(
                                                                value,
                                                            ) => [
                                                                Number(
                                                                    value,
                                                                ).toFixed(1),
                                                                'Média',
                                                            ]}
                                                        />
                                                        <ReferenceLine
                                                            y={7}
                                                            stroke="var(--color-status-approved)"
                                                            strokeDasharray="4 4"
                                                        />
                                                        <Bar
                                                            dataKey="average"
                                                            fill="var(--color-primary)"
                                                            radius={[
                                                                4, 4, 0, 0,
                                                            ]}
                                                            maxBarSize={44}
                                                        />
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>

                                <Card variant="institutional">
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2 text-base">
                                            <TrendingUp
                                                className="size-4 text-muted-foreground"
                                                strokeWidth={1.75}
                                            />
                                            <span>
                                                Impacto da Presença nas Notas
                                            </span>
                                        </CardTitle>
                                        <CardDescription>
                                            Correlação entre taxa de frequência
                                            (%) e média geral de cada estudante
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        {correlationData.length === 0 ? (
                                            <p className="py-12 text-center text-sm text-muted-foreground">
                                                É necessário possuir registros
                                                de chamada e notas na turma para
                                                gerar a correlação.
                                            </p>
                                        ) : (
                                            <div className="h-64 w-full">
                                                <ResponsiveContainer
                                                    width="100%"
                                                    height="100%"
                                                >
                                                    <ScatterChart
                                                        margin={{
                                                            top: 12,
                                                            right: 16,
                                                            left: -12,
                                                            bottom: 4,
                                                        }}
                                                    >
                                                        <CartesianGrid
                                                            strokeDasharray="3 3"
                                                            className="stroke-border"
                                                        />
                                                        <XAxis
                                                            type="number"
                                                            dataKey="attendance_rate"
                                                            name="Frequência"
                                                            unit="%"
                                                            domain={[0, 100]}
                                                            tick={{
                                                                fontSize: 12,
                                                            }}
                                                        />
                                                        <YAxis
                                                            type="number"
                                                            dataKey="average_grade"
                                                            name="Média"
                                                            domain={[0, 10]}
                                                            tick={{
                                                                fontSize: 12,
                                                            }}
                                                        />
                                                        <ZAxis
                                                            range={[70, 70]}
                                                        />
                                                        <ReferenceLine
                                                            x={75}
                                                            stroke="var(--color-status-failed)"
                                                            strokeDasharray="4 4"
                                                        />
                                                        <ReferenceLine
                                                            y={6}
                                                            stroke="var(--color-status-recovery)"
                                                            strokeDasharray="4 4"
                                                        />
                                                        <Tooltip
                                                            cursor={{
                                                                strokeDasharray:
                                                                    '3 3',
                                                            }}
                                                            formatter={(
                                                                value,
                                                                name,
                                                            ) => {
                                                                if (
                                                                    name ===
                                                                    'Frequência'
                                                                ) {
                                                                    return [
                                                                        `${value}%`,
                                                                        'Frequência',
                                                                    ]
                                                                }
                                                                return [
                                                                    Number(
                                                                        value,
                                                                    ).toFixed(
                                                                        1,
                                                                    ),
                                                                    'Média',
                                                                ]
                                                            }}
                                                            labelFormatter={(
                                                                _,
                                                                payload,
                                                            ) =>
                                                                payload?.[0]
                                                                    ?.payload
                                                                    ?.student_name ??
                                                                ''
                                                            }
                                                        />
                                                        <Scatter
                                                            name="Estudantes"
                                                            data={
                                                                correlationData
                                                            }
                                                            fill="var(--color-primary)"
                                                        />
                                                    </ScatterChart>
                                                </ResponsiveContainer>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Per-student breakdown table */}
                            <Card variant="institutional">
                                <CardHeader>
                                    <CardTitle className="text-base">
                                        Panorama Individual da Turma
                                    </CardTitle>
                                    <CardDescription>
                                        Média geral e frequência acumulada por
                                        estudante
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="overflow-x-auto">
                                    {(performanceReport.students_performance
                                        ?.length ?? 0) === 0 ? (
                                        <p className="py-8 text-center text-sm text-muted-foreground">
                                            Nenhum estudante vinculado a esta
                                            turma.
                                        </p>
                                    ) : (
                                        <Table bordered>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead className="w-28">
                                                        Matrícula
                                                    </TableHead>
                                                    <TableHead>
                                                        Estudante
                                                    </TableHead>
                                                    <TableHead className="w-28 text-center">
                                                        Média Geral
                                                    </TableHead>
                                                    <TableHead className="w-32 text-center">
                                                        Frequência
                                                    </TableHead>
                                                    <TableHead className="w-24 text-center">
                                                        Faltas
                                                    </TableHead>
                                                    <TableHead className="w-32 text-right">
                                                        Histórico
                                                    </TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {performanceReport.students_performance?.map(
                                                    (student) => {
                                                        const highAbsence =
                                                            student.absence_rate >
                                                            25
                                                        const avgClass =
                                                            student.average_grade ===
                                                            null
                                                                ? 'text-muted-foreground'
                                                                : student.average_grade >=
                                                                    7
                                                                  ? 'text-status-approved'
                                                                  : student.average_grade >=
                                                                      5
                                                                    ? 'text-status-recovery'
                                                                    : 'text-status-failed'
                                                        return (
                                                            <TableRow
                                                                key={
                                                                    student.student_id
                                                                }
                                                            >
                                                                <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                                                                    {
                                                                        student.registration_number
                                                                    }
                                                                </TableCell>
                                                                <TableCell className="font-medium text-foreground">
                                                                    {
                                                                        student.student_name
                                                                    }
                                                                </TableCell>
                                                                <TableCell
                                                                    className={`text-center font-semibold tabular-nums ${avgClass}`}
                                                                >
                                                                    {student.average_grade !==
                                                                    null
                                                                        ? student.average_grade.toFixed(
                                                                              1,
                                                                          )
                                                                        : '—'}
                                                                </TableCell>
                                                                <TableCell
                                                                    className={`text-center font-medium tabular-nums ${
                                                                        highAbsence
                                                                            ? 'text-status-failed'
                                                                            : 'text-foreground'
                                                                    }`}
                                                                >
                                                                    {student.attendance_rate !==
                                                                    null
                                                                        ? `${student.attendance_rate.toFixed(1)}%`
                                                                        : '—'}
                                                                </TableCell>
                                                                <TableCell className="text-center tabular-nums text-muted-foreground">
                                                                    {
                                                                        student.absences
                                                                    }
                                                                    /
                                                                    {
                                                                        student.total_days
                                                                    }
                                                                </TableCell>
                                                                <TableCell className="text-right">
                                                                    <Link
                                                                        href={`${NAVIGATION.ACADEMIC_RECORD}?studentId=${student.student_id}`}
                                                                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                                                    >
                                                                        <span>
                                                                            Abrir
                                                                        </span>
                                                                        <ExternalLink
                                                                            className="size-3"
                                                                            strokeWidth={
                                                                                1.75
                                                                            }
                                                                        />
                                                                    </Link>
                                                                </TableCell>
                                                            </TableRow>
                                                        )
                                                    },
                                                )}
                                            </TableBody>
                                        </Table>
                                    )}
                                </CardContent>
                            </Card>
                        </>
                    )}
                </TabsContent>

                <TabsContent value="alerts" className="space-y-5">
                    {/* Pedagogical attention alerts */}
                    <Card variant="institutional">
                        <CardHeader>
                            <CardTitle className="text-base">
                                Estudantes que Requerem Atenção
                            </CardTitle>
                            <CardDescription>
                                Identificação automática por faltas excessivas
                                (&gt; 25%), média baixa (&lt; 6,0) ou pendências
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="overflow-x-auto">
                            {attentionList.length === 0 ? (
                                <p className="py-8 text-center text-sm text-muted-foreground">
                                    Nenhum estudante em situação de atenção no
                                    momento.
                                </p>
                            ) : (
                                <Table bordered>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Estudante</TableHead>
                                            <TableHead>Motivo</TableHead>
                                            <TableHead>Detalhes</TableHead>
                                            <TableHead className="w-28">
                                                Prioridade
                                            </TableHead>
                                            <TableHead className="w-32 text-right">
                                                Ação
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {attentionList.map((item) => {
                                            const priority = getPriorityInfo(
                                                item.priority,
                                            )
                                            return (
                                                <TableRow
                                                    key={`${item.student_id}-${item.reason}-${item.details}`}
                                                >
                                                    <TableCell className="font-medium text-foreground">
                                                        {item.student_name}
                                                    </TableCell>
                                                    <TableCell className="whitespace-normal text-foreground">
                                                        {REASON_LABELS[
                                                            item.reason
                                                        ] ?? item.reason}
                                                    </TableCell>
                                                    <TableCell className="whitespace-normal tabular-nums text-muted-foreground">
                                                        {formatAttentionDetails(
                                                            item.reason,
                                                            item.details,
                                                        )}
                                                    </TableCell>
                                                    <TableCell>
                                                        <span
                                                            className={`font-medium ${priority.className}`}
                                                        >
                                                            {priority.label}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <Link
                                                            href={`${NAVIGATION.ACADEMIC_RECORD}?studentId=${item.student_id}`}
                                                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                                        >
                                                            <span>
                                                                Ver histórico
                                                            </span>
                                                            <ExternalLink
                                                                className="size-3"
                                                                strokeWidth={
                                                                    1.75
                                                                }
                                                            />
                                                        </Link>
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        })}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>

                    {/* Dedicated > 25% absence monitor */}
                    <Card variant="institutional">
                        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <CardTitle className="text-base">
                                    Monitoramento de Faltas (&gt; 25%)
                                </CardTitle>
                                <CardDescription>
                                    Controle legal de frequência mínima (75%)
                                    por estudante
                                </CardDescription>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <Button
                                    type="button"
                                    size="xs"
                                    variant={
                                        absenceFilter === 'all'
                                            ? 'default'
                                            : 'outline'
                                    }
                                    onClick={() => setAbsenceFilter('all')}
                                >
                                    Todos ({absenceReport.length})
                                </Button>
                                <Button
                                    type="button"
                                    size="xs"
                                    variant={
                                        absenceFilter === 'critical'
                                            ? 'default'
                                            : 'outline'
                                    }
                                    onClick={() => setAbsenceFilter('critical')}
                                >
                                    Acima de 25% ({criticalAbsencesCount})
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent className="overflow-x-auto">
                            {filteredAbsenceReport.length === 0 ? (
                                <p className="py-8 text-center text-sm text-muted-foreground">
                                    {absenceFilter === 'critical'
                                        ? 'Nenhum estudante ultrapassou o limite de 25% de faltas.'
                                        : 'Nenhum registro de frequência disponível.'}
                                </p>
                            ) : (
                                <Table bordered>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Estudante</TableHead>
                                            <TableHead className="w-28 text-center">
                                                Aulas
                                            </TableHead>
                                            <TableHead className="w-28 text-center">
                                                Faltas
                                            </TableHead>
                                            <TableHead className="w-32 text-center">
                                                Taxa de Faltas
                                            </TableHead>
                                            <TableHead className="w-40 text-right">
                                                Situação
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredAbsenceReport.map((item) => (
                                            <TableRow key={item.student_id}>
                                                <TableCell className="font-medium text-foreground">
                                                    <Link
                                                        href={`${NAVIGATION.ACADEMIC_RECORD}?studentId=${item.student_id}`}
                                                        className="hover:underline"
                                                    >
                                                        {item.student_name}
                                                    </Link>
                                                </TableCell>
                                                <TableCell className="text-center tabular-nums">
                                                    {item.total_days}
                                                </TableCell>
                                                <TableCell className="text-center tabular-nums">
                                                    {item.absences}
                                                </TableCell>
                                                <TableCell
                                                    className={`text-center font-semibold tabular-nums ${
                                                        item.needs_notification
                                                            ? 'text-status-failed'
                                                            : 'text-foreground'
                                                    }`}
                                                >
                                                    {item.absence_rate.toFixed(
                                                        1,
                                                    )}
                                                    %
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <span
                                                        className={
                                                            item.needs_notification
                                                                ? 'font-medium text-status-failed'
                                                                : 'font-medium text-status-approved'
                                                        }
                                                    >
                                                        {item.needs_notification
                                                            ? 'Acima do limite'
                                                            : 'Regular'}
                                                    </span>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="efficiency">
                    <EfficiencyTabPanel groups={groups} />
                </TabsContent>
            </Tabs>
        </div>
    )
}
