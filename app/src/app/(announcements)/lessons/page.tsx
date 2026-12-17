'use client'

import { Clock } from 'lucide-react'
import { useState } from 'react'
import { FullScreenError } from '@/components/FullScreenError'
import { FullScreenLoading } from '@/components/FullScreenLoading'
import SelectObject from '@/components/SelectObject'
import { PageHeader } from '@/components/school/PageHeader'
import { Badge } from '@/components/ui/badge'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { useGroups } from '@/hooks/useGroup'
import { useGroupLessons } from '@/hooks/useGroupLesson'
import { SCHOOL_INFO } from '@/lib/school'

const PERIOD_LABELS = [
    '1º Horário',
    '2º Horário',
    '3º Horário',
    '4º Horário',
    '5º Horário',
    '6º Horário',
]

export default function LessonsPage() {
    const [selectedGroup, setSelectedGroup] = useState<number>()
    const { groups, loading: loadingGroups, error: errorGroups } = useGroups()
    const {
        data: lessons,
        loading: loadingLessons,
        error: errorLessons,
        refetchLessons,
    } = useGroupLessons(selectedGroup)

    const handleSelectedGroup = (value?: number) => {
        setSelectedGroup(value)
        refetchLessons()
    }

    if (loadingGroups || loadingLessons) return <FullScreenLoading />
    if (errorGroups) return <FullScreenError error={errorGroups} />
    if (errorLessons) return <FullScreenError error={errorLessons} />

    const selectedGroupObj = groups.find((g) => g.id === selectedGroup)

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Acadêmico"
                badge={`${SCHOOL_INFO.academicYear} · ${SCHOOL_INFO.currentTerm}`}
                title="Grade de Aulas"
                description="Selecione uma turma para consultar o quadro semanal de disciplinas e horários."
            />

            <Card variant="institutional">
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Clock
                                className="size-4 text-primary"
                                strokeWidth={1.75}
                            />
                            <span>
                                {selectedGroupObj
                                    ? `Horários — ${selectedGroupObj.full_name}`
                                    : 'Horários da Turma'}
                            </span>
                        </CardTitle>
                        <CardDescription>
                            Quadro de aulas distribuído por dia da semana e
                            período letivo.
                        </CardDescription>
                    </div>
                    <SelectObject
                        options={groups}
                        onSelect={handleSelectedGroup}
                    />
                </CardHeader>

                <CardContent>
                    {!selectedGroup ? (
                        <div className="py-10 text-center text-sm text-muted-foreground">
                            Escolha uma turma no seletor acima para exibir a
                            grade horária completa.
                        </div>
                    ) : !lessons || lessons.length === 0 ? (
                        <div className="py-10 text-center text-sm text-muted-foreground">
                            Nenhuma aula encontrada para esta turma.
                        </div>
                    ) : (
                        <Table bordered className="w-full">
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Dia da Semana</TableHead>
                                    {PERIOD_LABELS.map((period) => (
                                        <TableHead
                                            key={period}
                                            className="text-center"
                                        >
                                            {period}
                                        </TableHead>
                                    ))}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {lessons.map(({ day, lessons: dayLessons }) => (
                                    <TableRow key={day}>
                                        <TableCell className="font-semibold text-foreground">
                                            {day}
                                        </TableCell>
                                        {dayLessons.map((lesson, idx) => (
                                            <TableCell
                                                key={
                                                    lesson?.id ??
                                                    `${day}-slot-${idx}`
                                                }
                                                className="text-center"
                                            >
                                                {lesson?.subject_details
                                                    ?.short_name ? (
                                                    <Badge variant="institutional">
                                                        {
                                                            lesson
                                                                .subject_details
                                                                .short_name
                                                        }
                                                    </Badge>
                                                ) : (
                                                    <span className="text-muted-foreground">
                                                        —
                                                    </span>
                                                )}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
