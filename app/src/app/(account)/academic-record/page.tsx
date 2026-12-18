'use client'

import {
    AlertOctagon,
    BookOpenCheck,
    CalendarCheck2,
    FileBadge2,
    FileDown,
    FileUp,
    Plus,
    ShieldAlert,
    Trash2,
} from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import {
    AbsenceJustificationsPanel,
    OfficialDeclarationsPanel,
} from '@/components/academic/JustificationsAndDeclarationsPanels'
import { FullScreenError } from '@/components/FullScreenError'
import { FullScreenLoading } from '@/components/FullScreenLoading'
import { GradesTableCard } from '@/components/GradesTableCard'
import { PageHeader } from '@/components/school/PageHeader'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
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
import { Textarea } from '@/components/ui/textarea'
import { DigitalStudentCard } from '@/components/user/DigitalStudentCard'
import { ROUTES } from '@/config'
import { useStudentAcademicReport } from '@/hooks/useAcademicReports'
import { useSuspensions, useWarnings } from '@/hooks/useOccurrences'
import { usePresences } from '@/hooks/usePresences'
import { useStudents } from '@/hooks/useStudents'
import { useUser } from '@/hooks/useUser'
import { formatDateBr, getLocalDateIso } from '@/lib/formatters'
import type { GuardianProps } from '@/types/guardian'
import type { StudentProps, StudentSubjectGradesProps } from '@/types/student'
import { UserRole } from '@/types/user'
import { openPdfInline } from '@/utils/download-file'

const warningSchema = z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe uma data válida.'),
    reason: z
        .string()
        .trim()
        .min(5, 'Descreva o motivo com pelo menos 5 caracteres.'),
})

const suspensionSchema = z
    .object({
        start_date: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe a data inicial.'),
        end_date: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe a data final.'),
        reason: z
            .string()
            .trim()
            .min(5, 'Descreva o motivo com pelo menos 5 caracteres.'),
    })
    .refine((data) => data.end_date >= data.start_date, {
        message: 'A data final deve ser igual ou posterior à data inicial.',
        path: ['end_date'],
    })

function getTodayIso(): string {
    return getLocalDateIso()
}

function AcademicRecordContent() {
    const searchParams = useSearchParams()
    const queryStudentId = searchParams.get('studentId')

    const { data: userInfo, loading: loadingUser } = useUser()
    const role = userInfo?.role

    const canSelectStudent =
        role === UserRole.PROFESSOR ||
        role === UserRole.STAFF ||
        role === UserRole.SUPERUSER
    const canManageOccurrences =
        role === UserRole.STAFF || role === UserRole.SUPERUSER

    const { data: students, loading: loadingStudents } =
        useStudents(canSelectStudent)

    const [selectedStudentId, setSelectedStudentId] = useState<string>('')

    const resolvedStudentId = useMemo<number | null>(() => {
        if (!userInfo) return null
        if (role === UserRole.STUDENT && userInfo.profile_details) {
            const studentProfile = userInfo.profile_details as StudentProps
            return studentProfile.id ?? null
        }
        if (role === UserRole.GUARDIAN && userInfo.profile_details) {
            const guardianProfile = userInfo.profile_details as GuardianProps
            return guardianProfile.student ?? null
        }
        if (canSelectStudent) {
            if (selectedStudentId) return Number(selectedStudentId)
            return null
        }
        return null
    }, [userInfo, role, canSelectStudent, selectedStudentId])

    useEffect(() => {
        if (!canSelectStudent || students.length === 0) return
        if (
            queryStudentId &&
            students.some((s) => String(s.id) === queryStudentId)
        ) {
            setSelectedStudentId(queryStudentId)
            return
        }
        if (!selectedStudentId) {
            setSelectedStudentId(String(students[0].id))
        }
    }, [canSelectStudent, students, queryStudentId, selectedStudentId])

    const {
        data: report,
        loading: loadingReport,
        error: errorReport,
        refetch: refetchReport,
    } = useStudentAcademicReport(resolvedStudentId)

    const { data: allPresences, loading: loadingPresences } = usePresences(
        Boolean(resolvedStudentId),
        { studentId: resolvedStudentId ?? undefined },
    )
    const {
        data: allWarnings,
        loading: loadingWarnings,
        createWarning,
        deleteWarning,
    } = useWarnings(Boolean(resolvedStudentId), {
        studentId: resolvedStudentId ?? undefined,
    })
    const {
        data: allSuspensions,
        loading: loadingSuspensions,
        createSuspension,
        deleteSuspension,
    } = useSuspensions(Boolean(resolvedStudentId), {
        studentId: resolvedStudentId ?? undefined,
    })

    // Warning dialog state
    const [warningDialogOpen, setWarningDialogOpen] = useState(false)
    const [warningDate, setWarningDate] = useState(getTodayIso())
    const [warningReason, setWarningReason] = useState('')
    const [warningError, setWarningError] = useState<string | null>(null)
    const [savingWarning, setSavingWarning] = useState(false)

    // Suspension dialog state
    const [suspensionDialogOpen, setSuspensionDialogOpen] = useState(false)
    const [suspensionStart, setSuspensionStart] = useState(getTodayIso())
    const [suspensionEnd, setSuspensionEnd] = useState(getTodayIso())
    const [suspensionReason, setSuspensionReason] = useState('')
    const [suspensionError, setSuspensionError] = useState<string | null>(null)
    const [savingSuspension, setSavingSuspension] = useState(false)

    // Delete occurrence confirmation
    const [deletingOccurrence, setDeletingOccurrence] = useState<{
        type: 'warning' | 'suspension'
        id: number
    } | null>(null)

    const studentPresences = useMemo(() => {
        if (!resolvedStudentId) return []
        return allPresences
            .filter((p) => p.student === resolvedStudentId)
            .sort((a, b) => b.date.localeCompare(a.date))
    }, [allPresences, resolvedStudentId])

    const studentWarnings = useMemo(() => {
        if (!resolvedStudentId) return []
        return allWarnings.filter((w) => w.student === resolvedStudentId)
    }, [allWarnings, resolvedStudentId])

    const studentSuspensions = useMemo(() => {
        if (!resolvedStudentId) return []
        return allSuspensions.filter((s) => s.student === resolvedStudentId)
    }, [allSuspensions, resolvedStudentId])

    const gradesTableRows = useMemo<StudentSubjectGradesProps[]>(() => {
        if (!report) return []
        return Object.entries(report.grades).map(([subject, details]) => ({
            subject,
            grades: [
                details.grades['1B'],
                details.grades['2B'],
                details.grades['3B'],
                details.grades['4B'],
            ],
        }))
    }, [report])

    const overallAverage = useMemo(() => {
        if (!report) return null
        const valid = Object.values(report.grades)
            .map((item) => item.average)
            .filter((avg): avg is number => typeof avg === 'number')
        if (valid.length === 0) return null
        return valid.reduce((a, b) => a + b, 0) / valid.length
    }, [report])

    const handleCreateWarning = async () => {
        if (!resolvedStudentId) return
        const parsed = warningSchema.safeParse({
            date: warningDate,
            reason: warningReason,
        })
        if (!parsed.success) {
            setWarningError(
                parsed.error.issues[0]?.message ?? 'Dados inválidos.',
            )
            return
        }

        setSavingWarning(true)
        setWarningError(null)
        try {
            await createWarning({
                student: resolvedStudentId,
                date: parsed.data.date,
                reason: parsed.data.reason,
            })
            toast.success('Advertência registrada com sucesso.')
            setWarningDialogOpen(false)
            setWarningReason('')
            void refetchReport()
        } catch {
            toast.error('Não foi possível registrar a advertência.')
        } finally {
            setSavingWarning(false)
        }
    }

    const handleCreateSuspension = async () => {
        if (!resolvedStudentId) return
        const parsed = suspensionSchema.safeParse({
            start_date: suspensionStart,
            end_date: suspensionEnd,
            reason: suspensionReason,
        })
        if (!parsed.success) {
            setSuspensionError(
                parsed.error.issues[0]?.message ?? 'Dados inválidos.',
            )
            return
        }

        setSavingSuspension(true)
        setSuspensionError(null)
        try {
            await createSuspension({
                student: resolvedStudentId,
                start_date: parsed.data.start_date,
                end_date: parsed.data.end_date,
                reason: parsed.data.reason,
            })
            toast.success('Suspensão registrada com sucesso.')
            setSuspensionDialogOpen(false)
            setSuspensionReason('')
            void refetchReport()
        } catch {
            toast.error('Não foi possível registrar a suspensão.')
        } finally {
            setSavingSuspension(false)
        }
    }

    const handleConfirmDeleteOccurrence = async () => {
        if (!deletingOccurrence) return
        try {
            if (deletingOccurrence.type === 'warning') {
                await deleteWarning(deletingOccurrence.id)
                toast.success('Advertência removida com sucesso.')
            } else {
                await deleteSuspension(deletingOccurrence.id)
                toast.success('Suspensão removida com sucesso.')
            }
            void refetchReport()
        } catch {
            toast.error('Não foi possível remover a ocorrência.')
        } finally {
            setDeletingOccurrence(null)
        }
    }

    if (loadingUser || (canSelectStudent && loadingStudents)) {
        return <FullScreenLoading />
    }

    if (!userInfo) {
        return <FullScreenError error="Usuário não autenticado." />
    }

    const attendanceRate = report
        ? Math.max(0, 100 - report.attendance.absence_rate)
        : 100
    const totalOccurrences = studentWarnings.length + studentSuspensions.length

    return (
        <div className="min-w-0 space-y-6">
            <PageHeader
                title="Histórico Acadêmico"
                description="Visão unificada de notas, frequência escolar, advertências, suspensões e documentos oficiais."
                actions={
                    resolvedStudentId ? (
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                type="button"
                                variant="default"
                                size="sm"
                                onClick={() =>
                                    void openPdfInline(
                                        ROUTES.STUDENT_DOWNLOAD_ACADEMIC_REPORT.replace(
                                            '{id}',
                                            String(resolvedStudentId),
                                        ),
                                        `historico-academico-${resolvedStudentId}.pdf`,
                                    )
                                }
                            >
                                <FileDown
                                    className="size-4"
                                    strokeWidth={1.75}
                                />
                                <span>Histórico PDF</span>
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    void openPdfInline(
                                        ROUTES.MY_GRADES.replace(
                                            '{id}',
                                            String(resolvedStudentId),
                                        ),
                                        `boletim-${resolvedStudentId}.pdf`,
                                    )
                                }
                            >
                                <FileDown
                                    className="size-4"
                                    strokeWidth={1.75}
                                />
                                <span>Boletim PDF</span>
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    void openPdfInline(
                                        ROUTES.MY_PRESENCE.replace(
                                            '{id}',
                                            String(resolvedStudentId),
                                        ),
                                        `frequencia-${resolvedStudentId}.pdf`,
                                    )
                                }
                            >
                                <FileDown
                                    className="size-4"
                                    strokeWidth={1.75}
                                />
                                <span>Frequência PDF</span>
                            </Button>
                        </div>
                    ) : null
                }
            />

            {canSelectStudent && (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div className="w-full space-y-1.5 sm:max-w-sm">
                        <Label htmlFor="academic-record-student-select">
                            Estudante
                        </Label>
                        <Select
                            value={selectedStudentId}
                            onValueChange={setSelectedStudentId}
                        >
                            <SelectTrigger id="academic-record-student-select">
                                <SelectValue placeholder="Selecione um estudante" />
                            </SelectTrigger>
                            <SelectContent>
                                {students.map((student) => (
                                    <SelectItem
                                        key={student.id}
                                        value={String(student.id)}
                                    >
                                        {student.full_name} (
                                        {student.registration_number})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            )}

            {!resolvedStudentId ? (
                <Card variant="institutional">
                    <CardContent className="py-10 text-center text-sm text-muted-foreground">
                        Nenhum estudante disponível para exibição do histórico
                        acadêmico.
                    </CardContent>
                </Card>
            ) : errorReport ? (
                <FullScreenError error={errorReport} />
            ) : loadingReport || !report ? (
                <FullScreenLoading />
            ) : (
                <>
                    {/* Student header & unified summary strip */}
                    <div className="rounded-lg border bg-card">
                        <div className="flex flex-col gap-1 border-b border-border/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h2 className="font-serif text-lg font-semibold text-foreground">
                                    {report.student_name}
                                </h2>
                                <p className="text-xs text-muted-foreground tabular-nums">
                                    Matrícula {report.registration_number}
                                    {report.group ? ` · ${report.group}` : ''}
                                </p>
                            </div>
                            {report.attendance.needs_attention && (
                                <span className="text-xs font-medium text-status-failed">
                                    Atenção: faltas acima de 25%
                                </span>
                            )}
                        </div>

                        <div className="grid grid-cols-2 divide-y sm:divide-x sm:divide-y-0 lg:grid-cols-4">
                            <div className="px-5 py-4">
                                <p className="text-xs font-medium text-muted-foreground">
                                    Média Geral
                                </p>
                                <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-foreground">
                                    {overallAverage !== null
                                        ? overallAverage.toFixed(1)
                                        : '—'}
                                </p>
                            </div>
                            <div className="px-5 py-4">
                                <p className="text-xs font-medium text-muted-foreground">
                                    Frequência
                                </p>
                                <p
                                    className={`mt-1 font-serif text-2xl font-semibold tabular-nums ${
                                        report.attendance.needs_attention
                                            ? 'text-status-failed'
                                            : 'text-status-approved'
                                    }`}
                                >
                                    {report.attendance.total_days > 0
                                        ? `${attendanceRate.toFixed(1)}%`
                                        : '—'}
                                </p>
                            </div>
                            <div className="px-5 py-4">
                                <p className="text-xs font-medium text-muted-foreground">
                                    Faltas Registradas
                                </p>
                                <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-foreground">
                                    {report.attendance.absences}
                                    <span className="text-sm font-normal text-muted-foreground">
                                        /{report.attendance.total_days}
                                    </span>
                                </p>
                            </div>
                            <div className="px-5 py-4">
                                <p className="text-xs font-medium text-muted-foreground">
                                    Ocorrências Disciplinares
                                </p>
                                <p
                                    className={`mt-1 font-serif text-2xl font-semibold tabular-nums ${
                                        totalOccurrences > 0
                                            ? 'text-status-recovery'
                                            : 'text-foreground'
                                    }`}
                                >
                                    {totalOccurrences}
                                </p>
                            </div>
                        </div>
                    </div>

                    <Tabs defaultValue="grades" className="space-y-4">
                        <TabsList>
                            <TabsTrigger value="grades" className="gap-1.5">
                                <BookOpenCheck
                                    className="size-4"
                                    strokeWidth={1.75}
                                />
                                <span>Boletim e Notas</span>
                            </TabsTrigger>
                            <TabsTrigger value="attendance" className="gap-1.5">
                                <CalendarCheck2
                                    className="size-4"
                                    strokeWidth={1.75}
                                />
                                <span>Frequência</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="occurrences"
                                className="gap-1.5"
                            >
                                <ShieldAlert
                                    className="size-4"
                                    strokeWidth={1.75}
                                />
                                <span>Ocorrências ({totalOccurrences})</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="justifications"
                                className="gap-1.5"
                            >
                                <FileUp className="size-4" strokeWidth={1.75} />
                                <span>Justificativas</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="declarations"
                                className="gap-1.5"
                            >
                                <FileBadge2
                                    className="size-4"
                                    strokeWidth={1.75}
                                />
                                <span>Declarações QR</span>
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="grades">
                            {gradesTableRows.length === 0 ? (
                                <Card variant="institutional">
                                    <CardContent className="py-10 text-center text-sm text-muted-foreground">
                                        Nenhuma disciplina com notas lançadas no
                                        ano letivo atual.
                                    </CardContent>
                                </Card>
                            ) : (
                                <GradesTableCard data={gradesTableRows} />
                            )}
                        </TabsContent>

                        <TabsContent value="attendance">
                            <Card variant="institutional">
                                <CardHeader>
                                    <CardTitle className="text-base">
                                        Registro de Frequência
                                    </CardTitle>
                                    <CardDescription className="tabular-nums">
                                        {report.attendance.presences} presenças
                                        e {report.attendance.absences} faltas em{' '}
                                        {report.attendance.total_days} dias
                                        letivos registrados
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="overflow-x-auto">
                                    {loadingPresences ? (
                                        <p className="py-6 text-sm text-muted-foreground">
                                            Carregando registros de
                                            frequência...
                                        </p>
                                    ) : studentPresences.length === 0 ? (
                                        <p className="py-8 text-center text-sm text-muted-foreground">
                                            Nenhum registro de chamada lançado
                                            para este estudante.
                                        </p>
                                    ) : (
                                        <Table bordered>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead className="w-40">
                                                        Data
                                                    </TableHead>
                                                    <TableHead>
                                                        Situação
                                                    </TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {studentPresences.map(
                                                    (item) => (
                                                        <TableRow key={item.id}>
                                                            <TableCell className="tabular-nums font-medium">
                                                                {formatDateBr(
                                                                    item.date,
                                                                )}
                                                            </TableCell>
                                                            <TableCell>
                                                                <span
                                                                    className={
                                                                        item.presence
                                                                            ? 'font-medium text-status-approved'
                                                                            : 'font-medium text-status-failed'
                                                                    }
                                                                >
                                                                    {item.presence
                                                                        ? 'Presente'
                                                                        : 'Falta'}
                                                                </span>
                                                            </TableCell>
                                                        </TableRow>
                                                    ),
                                                )}
                                            </TableBody>
                                        </Table>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>

                        <TabsContent value="occurrences" className="space-y-5">
                            {/* Warnings Card */}
                            <Card variant="institutional">
                                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div>
                                        <CardTitle className="text-base">
                                            Advertências
                                        </CardTitle>
                                        <CardDescription>
                                            Registros formais de advertência
                                            pedagógica ou disciplinar
                                        </CardDescription>
                                    </div>
                                    {canManageOccurrences && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() => {
                                                setWarningDate(getTodayIso())
                                                setWarningReason('')
                                                setWarningError(null)
                                                setWarningDialogOpen(true)
                                            }}
                                        >
                                            <Plus
                                                className="size-4"
                                                strokeWidth={1.75}
                                            />
                                            <span>Nova Advertência</span>
                                        </Button>
                                    )}
                                </CardHeader>
                                <CardContent className="overflow-x-auto">
                                    {loadingWarnings ? (
                                        <p className="py-6 text-sm text-muted-foreground">
                                            Carregando advertências...
                                        </p>
                                    ) : studentWarnings.length === 0 ? (
                                        <p className="py-8 text-center text-sm text-muted-foreground">
                                            Nenhuma advertência registrada para
                                            este estudante.
                                        </p>
                                    ) : (
                                        <Table bordered>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead className="w-32">
                                                        Data
                                                    </TableHead>
                                                    <TableHead>
                                                        Motivo
                                                    </TableHead>
                                                    <TableHead className="w-48">
                                                        Emitida por
                                                    </TableHead>
                                                    {canManageOccurrences && (
                                                        <TableHead className="w-20 text-right">
                                                            Ações
                                                        </TableHead>
                                                    )}
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {studentWarnings.map((item) => (
                                                    <TableRow key={item.id}>
                                                        <TableCell className="tabular-nums font-medium">
                                                            {formatDateBr(
                                                                item.date,
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="whitespace-normal text-foreground">
                                                            {item.reason}
                                                        </TableCell>
                                                        <TableCell className="text-muted-foreground">
                                                            {item.issued_by_name ??
                                                                'Secretaria'}
                                                        </TableCell>
                                                        {canManageOccurrences && (
                                                            <TableCell className="text-right">
                                                                <Button
                                                                    type="button"
                                                                    variant="ghost"
                                                                    size="xs"
                                                                    aria-label={`Excluir advertência de ${formatDateBr(item.date)}`}
                                                                    onClick={() =>
                                                                        setDeletingOccurrence(
                                                                            {
                                                                                type: 'warning',
                                                                                id: item.id,
                                                                            },
                                                                        )
                                                                    }
                                                                    className="text-muted-foreground hover:text-destructive"
                                                                >
                                                                    <Trash2
                                                                        className="size-3.5"
                                                                        strokeWidth={
                                                                            1.75
                                                                        }
                                                                    />
                                                                </Button>
                                                            </TableCell>
                                                        )}
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    )}
                                </CardContent>
                            </Card>

                            {/* Suspensions Card */}
                            <Card variant="institutional">
                                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div>
                                        <CardTitle className="text-base">
                                            Suspensões
                                        </CardTitle>
                                        <CardDescription>
                                            Afastamentos disciplinares com
                                            período definido
                                        </CardDescription>
                                    </div>
                                    {canManageOccurrences && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() => {
                                                const today = getTodayIso()
                                                setSuspensionStart(today)
                                                setSuspensionEnd(today)
                                                setSuspensionReason('')
                                                setSuspensionError(null)
                                                setSuspensionDialogOpen(true)
                                            }}
                                        >
                                            <Plus
                                                className="size-4"
                                                strokeWidth={1.75}
                                            />
                                            <span>Nova Suspensão</span>
                                        </Button>
                                    )}
                                </CardHeader>
                                <CardContent className="overflow-x-auto">
                                    {loadingSuspensions ? (
                                        <p className="py-6 text-sm text-muted-foreground">
                                            Carregando suspensões...
                                        </p>
                                    ) : studentSuspensions.length === 0 ? (
                                        <p className="py-8 text-center text-sm text-muted-foreground">
                                            Nenhuma suspensão registrada para
                                            este estudante.
                                        </p>
                                    ) : (
                                        <Table bordered>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead className="w-48">
                                                        Período
                                                    </TableHead>
                                                    <TableHead>
                                                        Motivo
                                                    </TableHead>
                                                    <TableHead className="w-48">
                                                        Emitida por
                                                    </TableHead>
                                                    {canManageOccurrences && (
                                                        <TableHead className="w-20 text-right">
                                                            Ações
                                                        </TableHead>
                                                    )}
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {studentSuspensions.map(
                                                    (item) => (
                                                        <TableRow key={item.id}>
                                                            <TableCell className="tabular-nums font-medium text-status-failed">
                                                                {formatDateBr(
                                                                    item.start_date,
                                                                )}{' '}
                                                                a{' '}
                                                                {formatDateBr(
                                                                    item.end_date,
                                                                )}
                                                            </TableCell>
                                                            <TableCell className="whitespace-normal text-foreground">
                                                                {item.reason}
                                                            </TableCell>
                                                            <TableCell className="text-muted-foreground">
                                                                {item.issued_by_name ??
                                                                    'Secretaria'}
                                                            </TableCell>
                                                            {canManageOccurrences && (
                                                                <TableCell className="text-right">
                                                                    <Button
                                                                        type="button"
                                                                        variant="ghost"
                                                                        size="xs"
                                                                        aria-label={`Excluir suspensão de ${formatDateBr(item.start_date)}`}
                                                                        onClick={() =>
                                                                            setDeletingOccurrence(
                                                                                {
                                                                                    type: 'suspension',
                                                                                    id: item.id,
                                                                                },
                                                                            )
                                                                        }
                                                                        className="text-muted-foreground hover:text-destructive"
                                                                    >
                                                                        <Trash2
                                                                            className="size-3.5"
                                                                            strokeWidth={
                                                                                1.75
                                                                            }
                                                                        />
                                                                    </Button>
                                                                </TableCell>
                                                            )}
                                                        </TableRow>
                                                    ),
                                                )}
                                            </TableBody>
                                        </Table>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>

                        <TabsContent value="justifications">
                            <AbsenceJustificationsPanel
                                studentId={resolvedStudentId}
                                onUpdated={() => void refetchReport()}
                            />
                        </TabsContent>

                        <TabsContent value="declarations" className="space-y-5">
                            <OfficialDeclarationsPanel
                                studentId={resolvedStudentId}
                            />
                            <DigitalStudentCard studentId={resolvedStudentId} />
                        </TabsContent>
                    </Tabs>
                </>
            )}

            {/* Create Warning Dialog */}
            <Dialog
                open={warningDialogOpen}
                onOpenChange={setWarningDialogOpen}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <ShieldAlert
                                className="size-4"
                                strokeWidth={1.75}
                            />
                            <span>Registrar Advertência</span>
                        </DialogTitle>
                        <DialogDescription>
                            O registro será vinculado ao histórico disciplinar
                            de {report?.student_name}.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="warning-date">Data</Label>
                            <Input
                                id="warning-date"
                                type="date"
                                value={warningDate}
                                onChange={(e) => setWarningDate(e.target.value)}
                                className="tabular-nums"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="warning-reason">Motivo</Label>
                            <Textarea
                                id="warning-reason"
                                rows={4}
                                placeholder="Descreva a ocorrência de forma objetiva..."
                                value={warningReason}
                                onChange={(e) =>
                                    setWarningReason(e.target.value)
                                }
                            />
                        </div>
                        {warningError && (
                            <p className="text-xs text-destructive">
                                {warningError}
                            </p>
                        )}
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setWarningDialogOpen(false)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            onClick={() => void handleCreateWarning()}
                            disabled={savingWarning}
                        >
                            {savingWarning
                                ? 'Registrando...'
                                : 'Salvar advertência'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Create Suspension Dialog */}
            <Dialog
                open={suspensionDialogOpen}
                onOpenChange={setSuspensionDialogOpen}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <AlertOctagon
                                className="size-4"
                                strokeWidth={1.75}
                            />
                            <span>Registrar Suspensão</span>
                        </DialogTitle>
                        <DialogDescription>
                            Defina o período e a justificativa da suspensão de{' '}
                            {report?.student_name}.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-2">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="suspension-start">
                                    Data Inicial
                                </Label>
                                <Input
                                    id="suspension-start"
                                    type="date"
                                    value={suspensionStart}
                                    onChange={(e) =>
                                        setSuspensionStart(e.target.value)
                                    }
                                    className="tabular-nums"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="suspension-end">
                                    Data Final
                                </Label>
                                <Input
                                    id="suspension-end"
                                    type="date"
                                    value={suspensionEnd}
                                    onChange={(e) =>
                                        setSuspensionEnd(e.target.value)
                                    }
                                    className="tabular-nums"
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="suspension-reason">Motivo</Label>
                            <Textarea
                                id="suspension-reason"
                                rows={4}
                                placeholder="Descreva a justificativa da suspensão..."
                                value={suspensionReason}
                                onChange={(e) =>
                                    setSuspensionReason(e.target.value)
                                }
                            />
                        </div>
                        {suspensionError && (
                            <p className="text-xs text-destructive">
                                {suspensionError}
                            </p>
                        )}
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setSuspensionDialogOpen(false)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            onClick={() => void handleCreateSuspension()}
                            disabled={savingSuspension}
                        >
                            {savingSuspension
                                ? 'Registrando...'
                                : 'Salvar suspensão'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Occurrence Confirmation */}
            <AlertDialog
                open={Boolean(deletingOccurrence)}
                onOpenChange={(open) => {
                    if (!open) setDeletingOccurrence(null)
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Remover{' '}
                            {deletingOccurrence?.type === 'warning'
                                ? 'advertência'
                                : 'suspensão'}
                            ?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta ação removerá o registro disciplinar do
                            histórico do estudante.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => void handleConfirmDeleteOccurrence()}
                        >
                            Remover
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}

export default function AcademicRecordPage() {
    return (
        <Suspense fallback={<FullScreenLoading />}>
            <AcademicRecordContent />
        </Suspense>
    )
}
