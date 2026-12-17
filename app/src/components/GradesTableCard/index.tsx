'use client'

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
import type { StudentSubjectGradesProps } from '@/types/student'

function getAverageStatus(avg: number, hasGrades: boolean) {
    if (!hasGrades) {
        return { label: 'Sem notas', className: 'text-muted-foreground' }
    }
    if (avg >= 7) {
        return { label: 'Aprovado', className: 'text-status-approved' }
    }
    if (avg >= 5) {
        return { label: 'Recuperação', className: 'text-status-recovery' }
    }
    return { label: 'Atenção', className: 'text-status-failed' }
}

export function GradesTableCard({
    data,
    embedded = false,
}: {
    data: StudentSubjectGradesProps[]
    embedded?: boolean
}) {
    const bimesters = ['1º Bim', '2º Bim', '3º Bim', '4º Bim']

    const tableContent = (
        <Table bordered className="min-w-full">
            <TableHeader>
                <TableRow>
                    <TableHead>Matéria</TableHead>
                    {bimesters.map((bim) => (
                        <TableHead key={bim} className="text-center">
                            {bim}
                        </TableHead>
                    ))}
                    <TableHead className="text-center">Média</TableHead>
                    <TableHead className="text-right">Situação</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.map((item) => {
                    const validGrades = item.grades.filter(
                        (note): note is number => typeof note === 'number',
                    )
                    const average =
                        validGrades.reduce((acc, n) => acc + n, 0) /
                        (validGrades.length || 1)
                    const status = getAverageStatus(
                        average,
                        validGrades.length > 0,
                    )
                    return (
                        <TableRow key={item.subject}>
                            <TableCell className="font-medium text-foreground">
                                {item.subject}
                            </TableCell>
                            {(['1b', '2b', '3b', '4b'] as const).map(
                                (bimester, idx) => {
                                    const note = item.grades[idx]
                                    return (
                                        <TableCell
                                            key={`${item.subject}-${bimester}`}
                                            className="text-center tabular-nums"
                                        >
                                            {typeof note === 'number'
                                                ? note.toFixed(1)
                                                : '-'}
                                        </TableCell>
                                    )
                                },
                            )}
                            <TableCell className="text-center font-semibold tabular-nums">
                                {average.toFixed(1)}
                            </TableCell>
                            <TableCell className="text-right">
                                <span
                                    className={`font-medium ${status.className}`}
                                >
                                    {status.label}
                                </span>
                            </TableCell>
                        </TableRow>
                    )
                })}
            </TableBody>
        </Table>
    )

    if (embedded) {
        return tableContent
    }

    return (
        <Card variant="institutional" className="w-full">
            <CardHeader>
                <CardTitle>Boletim Escolar</CardTitle>
                <CardDescription>
                    Notas bimestrais por disciplina e média anual consolidada
                </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
                {tableContent}
            </CardContent>
        </Card>
    )
}
