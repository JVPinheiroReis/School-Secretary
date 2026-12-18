'use client'

import { Download, FileSpreadsheet } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts'
import { toast } from 'sonner'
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
import { ROUTES } from '@/config'
import { useUser } from '@/hooks/useUser'
import api from '@/services/api'
import type { GroupProps } from '@/types/group'
import { UserRole } from '@/types/user'

interface EfficiencyAnalysisResponse {
    approval_analysis: {
        total_students: number
        approved_students: number
        failed_students: number
        approval_rate: number
        year: number
        group: string
    }
    dropout_analysis: {
        total_enrolled: number
        active_students: number
        dropout_students: number
        dropout_rate: number
        year: number
        group: string
    }
    summary: {
        year: number
        group: string
        total_students_evaluated: number
        approval_rate: number
        dropout_rate: number
        retention_rate: number
    }
}

export function EfficiencyTabPanel({ groups }: { groups: GroupProps[] }) {
    const { data: userInfo } = useUser()
    const isStaff =
        userInfo?.role === UserRole.STAFF ||
        userInfo?.role === UserRole.SUPERUSER

    const currentYear = new Date().getFullYear()
    const [year, setYear] = useState(String(currentYear))
    const [groupId, setGroupId] = useState('ALL')
    const [analysis, setAnalysis] = useState<EfficiencyAnalysisResponse | null>(
        null,
    )
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        let mounted = true
        setLoading(true)
        const url =
            groupId === 'ALL'
                ? `${ROUTES.EFFICIENCY_ANALYSIS}?year=${year}`
                : `${ROUTES.GROUP_EFFICIENCY_ANALYSIS.replace('{id}', groupId)}?year=${year}`
        void api
            .get<EfficiencyAnalysisResponse>(url)
            .then((res) => {
                if (mounted) setAnalysis(res.data)
            })
            .catch(() => {
                if (mounted) setAnalysis(null)
            })
            .finally(() => {
                if (mounted) setLoading(false)
            })
        return () => {
            mounted = false
        }
    }, [year, groupId])

    const handleDownloadExport = async (
        dataset: 'students' | 'grades' | 'presences' | 'tuitions',
        format: 'csv' | 'xlsx',
    ) => {
        try {
            const res = await api.get(
                `${ROUTES.STUDENTS_EXPORT}?dataset=${dataset}&export_format=${format}&year=${year}`,
                { responseType: 'blob' },
            )
            const blob = new Blob([res.data])
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = `school-secretary-${dataset}-${year}.${format}`
            link.click()
            URL.revokeObjectURL(url)
            toast.success(`Exportação ${format.toUpperCase()} concluída.`)
        } catch {
            toast.error('Não foi possível exportar os dados.')
        }
    }

    const chartData = analysis
        ? [
              {
                  metric: 'Aprovação',
                  rate: analysis.summary.approval_rate,
              },
              {
                  metric: 'Reprovação',
                  rate:
                      analysis.approval_analysis.total_students > 0
                          ? Number(
                                (
                                    (analysis.approval_analysis
                                        .failed_students /
                                        analysis.approval_analysis
                                            .total_students) *
                                    100
                                ).toFixed(2),
                            )
                          : 0,
              },
              {
                  metric: 'Retenção',
                  rate: analysis.summary.retention_rate,
              },
              {
                  metric: 'Evasão',
                  rate: analysis.summary.dropout_rate,
              },
          ]
        : []

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-end gap-3">
                <div className="w-44 space-y-1.5">
                    <Label htmlFor="eff-year">Ano Letivo</Label>
                    <Select value={year} onValueChange={setYear}>
                        <SelectTrigger id="eff-year">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {[
                                currentYear,
                                currentYear - 1,
                                currentYear - 2,
                            ].map((y) => (
                                <SelectItem key={y} value={String(y)}>
                                    {y}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="w-64 space-y-1.5">
                    <Label htmlFor="eff-group">Turma</Label>
                    <Select value={groupId} onValueChange={setGroupId}>
                        <SelectTrigger id="eff-group">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">Todas as turmas</SelectItem>
                            {groups.map((g) => (
                                <SelectItem key={g.id} value={String(g.id)}>
                                    {g.full_name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {loading || !analysis ? (
                <Card variant="institutional">
                    <CardContent className="py-8 text-sm text-muted-foreground">
                        {loading
                            ? 'Carregando análise de eficiência escolar...'
                            : 'Não foi possível carregar os indicadores de eficiência.'}
                    </CardContent>
                </Card>
            ) : (
                <>
                    <div className="grid grid-cols-2 divide-y rounded-lg border bg-card sm:divide-x sm:divide-y-0 lg:grid-cols-4">
                        <div className="px-5 py-4">
                            <p className="text-xs font-medium text-muted-foreground">
                                Taxa de Aprovação
                            </p>
                            <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-status-approved">
                                {analysis.summary.approval_rate.toFixed(1)}%
                            </p>
                        </div>
                        <div className="px-5 py-4">
                            <p className="text-xs font-medium text-muted-foreground">
                                Reprovados / Atenção
                            </p>
                            <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-foreground">
                                {analysis.approval_analysis.failed_students}
                            </p>
                        </div>
                        <div className="px-5 py-4">
                            <p className="text-xs font-medium text-muted-foreground">
                                Taxa de Retenção
                            </p>
                            <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-status-info">
                                {analysis.summary.retention_rate.toFixed(1)}%
                            </p>
                        </div>
                        <div className="px-5 py-4">
                            <p className="text-xs font-medium text-muted-foreground">
                                Taxa de Evasão
                            </p>
                            <p
                                className={`mt-1 font-serif text-2xl font-semibold tabular-nums ${
                                    analysis.summary.dropout_rate > 10
                                        ? 'text-status-failed'
                                        : 'text-foreground'
                                }`}
                            >
                                {analysis.summary.dropout_rate.toFixed(1)}%
                            </p>
                        </div>
                    </div>

                    <Card variant="institutional">
                        <CardHeader>
                            <CardTitle className="text-base">
                                Eficiência Escolar ({analysis.summary.year})
                            </CardTitle>
                            <CardDescription>
                                Comparativo percentual de aprovação, reprovação,
                                retenção e evasão
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                        data={chartData}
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
                                            dataKey="metric"
                                            tick={{ fontSize: 12 }}
                                        />
                                        <YAxis
                                            domain={[0, 100]}
                                            unit="%"
                                            tick={{ fontSize: 12 }}
                                        />
                                        <Tooltip
                                            formatter={(value) => [
                                                `${Number(value).toFixed(1)}%`,
                                                'Índice',
                                            ]}
                                        />
                                        <Bar
                                            dataKey="rate"
                                            fill="var(--color-primary)"
                                            radius={[4, 4, 0, 0]}
                                            maxBarSize={52}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>
                </>
            )}

            {isStaff && (
                <Card variant="institutional">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <FileSpreadsheet
                                className="size-4"
                                strokeWidth={1.75}
                            />
                            <span>Exportação em Massa (CSV / Excel)</span>
                        </CardTitle>
                        <CardDescription>
                            Exporte bases completas de boletins, frequência,
                            financeiro e cadastro de alunos do ano {year}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            {(
                                [
                                    ['grades', 'Boletins / Notas'],
                                    ['presences', 'Frequência'],
                                    ['tuitions', 'Financeiro'],
                                    ['students', 'Cadastro de Alunos'],
                                ] as const
                            ).map(([dataset, label]) => (
                                <div
                                    key={dataset}
                                    className="flex flex-col gap-2 rounded-md border border-border/70 p-3.5"
                                >
                                    <p className="text-sm font-medium text-foreground">
                                        {label}
                                    </p>
                                    <div className="flex gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="xs"
                                            onClick={() =>
                                                void handleDownloadExport(
                                                    dataset,
                                                    'csv',
                                                )
                                            }
                                        >
                                            <Download className="size-3.5" />
                                            <span>CSV</span>
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="xs"
                                            onClick={() =>
                                                void handleDownloadExport(
                                                    dataset,
                                                    'xlsx',
                                                )
                                            }
                                        >
                                            <FileSpreadsheet className="size-3.5" />
                                            <span>Excel</span>
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
