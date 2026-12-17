'use client'

import type { ColumnDef } from '@tanstack/react-table'
import { CalendarDays, TableIcon } from 'lucide-react'
import { useMemo } from 'react'
import { FullScreenError } from '@/components/FullScreenError'
import { FullScreenLoading } from '@/components/FullScreenLoading'
import {
    AcademicCalendar,
    type SchoolCalendarEntry,
} from '@/components/school/AcademicCalendar'
import { PageHeader } from '@/components/school/PageHeader'
import {
    SchoolDataTable,
    SortableColumnHeader,
} from '@/components/school/SchoolDataTable'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAgenda } from '@/hooks/useAgenda'
import { SCHOOL_INFO } from '@/lib/school'
import type { AgendaItemProps } from '@/types/agendaItem'

export default function AgendaPage() {
    const { data, loading, error } = useAgenda()

    const subjectOptions = useMemo(() => {
        const names = new Set<string>()
        for (const item of data) {
            if (item.subject_details?.full_name) {
                names.add(item.subject_details.full_name)
            }
        }
        return Array.from(names)
            .sort()
            .map((name) => ({ label: name, value: name }))
    }, [data])

    const calendarEntries = useMemo<SchoolCalendarEntry[]>(
        () =>
            data.map((item) => ({
                id: item.id,
                title: item.subject_details?.short_name
                    ? `[${item.subject_details.short_name}] ${item.title}`
                    : item.title,
                startDate: item.date,
                time: item.time,
                description: item.description,
                category: item.title.toLowerCase().includes('prova')
                    ? 'exam'
                    : 'activity',
            })),
        [data],
    )

    const columns = useMemo<ColumnDef<AgendaItemProps>[]>(
        () => [
            {
                accessorKey: 'title',
                header: ({ column }) => (
                    <SortableColumnHeader
                        label="Atividade"
                        onClick={() =>
                            column.toggleSorting(column.getIsSorted() === 'asc')
                        }
                    />
                ),
                cell: ({ row }) => (
                    <div className="max-w-xs whitespace-normal">
                        <p className="font-medium text-foreground">
                            {row.original.title}
                        </p>
                        {row.original.description && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                                {row.original.description}
                            </p>
                        )}
                    </div>
                ),
            },
            {
                id: 'subject',
                accessorFn: (row) => row.subject_details?.full_name ?? 'Geral',
                header: 'Disciplina',
                cell: ({ row }) => (
                    <Badge variant="institutional">
                        {row.original.subject_details?.full_name || 'Geral'}
                    </Badge>
                ),
            },
            {
                accessorKey: 'date',
                header: ({ column }) => (
                    <SortableColumnHeader
                        label="Data"
                        onClick={() =>
                            column.toggleSorting(column.getIsSorted() === 'asc')
                        }
                    />
                ),
                cell: ({ row }) => (
                    <span className="tabular-nums font-medium">
                        {row.original.date}
                    </span>
                ),
            },
            {
                accessorKey: 'time',
                header: 'Horário',
                cell: ({ row }) => (
                    <span className="tabular-nums text-muted-foreground">
                        {row.original.time || '—'}
                    </span>
                ),
            },
        ],
        [],
    )

    if (loading) return <FullScreenLoading />
    if (error) return <FullScreenError error={error} />

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Acadêmico"
                badge={`${SCHOOL_INFO.academicYear} · ${SCHOOL_INFO.currentTerm}`}
                title="Atividades e Agenda"
                description="Acompanhe avaliações, entregas de trabalhos e atividades programadas por disciplina."
            />

            {data.length === 0 ? (
                <Card variant="institutional">
                    <CardContent className="py-10 text-center text-sm text-muted-foreground">
                        Nenhuma informação encontrada na agenda.
                    </CardContent>
                </Card>
            ) : (
                <Tabs defaultValue="table">
                    <TabsList>
                        <TabsTrigger value="table">
                            <TableIcon className="size-3.5" />
                            <span>Tabela</span>
                        </TabsTrigger>
                        <TabsTrigger value="calendar">
                            <CalendarDays className="size-3.5" />
                            <span>Calendário</span>
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="table">
                        <Card variant="institutional">
                            <CardContent>
                                <SchoolDataTable
                                    columns={columns}
                                    data={data}
                                    searchPlaceholder="Buscar atividade ou disciplina..."
                                    filterColumnId="subject"
                                    filterLabel="Disciplina"
                                    filterOptions={subjectOptions}
                                    exportFilename="agenda-escolar"
                                />
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="calendar">
                        <AcademicCalendar
                            entries={calendarEntries}
                            emptyMessage="Nenhuma atividade agendada no calendário."
                        />
                    </TabsContent>
                </Tabs>
            )}
        </div>
    )
}
