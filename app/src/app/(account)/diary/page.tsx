'use client'

import {
    BookCheck,
    CheckCheck,
    ClipboardEdit,
    Pencil,
    Plus,
    Save,
    Trash2,
    UserCheck,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { FullScreenError } from '@/components/FullScreenError'
import { FullScreenLoading } from '@/components/FullScreenLoading'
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
import { Switch } from '@/components/ui/switch'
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
import { useGrades } from '@/hooks/useGrades'
import { useGroups } from '@/hooks/useGroup'
import { usePresences } from '@/hooks/usePresences'
import { useStudents } from '@/hooks/useStudents'
import { useSubjects } from '@/hooks/useSubjects'
import { useUser } from '@/hooks/useUser'
import { formatDateBr, getLocalDateIso } from '@/lib/formatters'
import type { GradeProps } from '@/types/grade'
import type { StudentProps } from '@/types/student'
import { UserRole } from '@/types/user'

const BIMESTERS = [
    { value: '1B', label: '1º Bimestre' },
    { value: '2B', label: '2º Bimestre' },
    { value: '3B', label: '3º Bimestre' },
    { value: '4B', label: '4º Bimestre' },
] as const

const gradeValueSchema = z
    .number({ message: 'Informe uma nota numérica válida.' })
    .min(0, 'A nota mínima é 0,0.')
    .max(10, 'A nota máxima é 10,0.')

function getTodayIso(): string {
    return getLocalDateIso()
}

function getGradeStatus(value: number | null) {
    if (value === null) {
        return { label: 'Não lançada', className: 'text-muted-foreground' }
    }
    if (value >= 7) {
        return { label: 'Aprovado', className: 'text-status-approved' }
    }
    if (value >= 5) {
        return { label: 'Recuperação', className: 'text-status-recovery' }
    }
    return { label: 'Atenção', className: 'text-status-failed' }
}

const ALLOWED_ROLES: UserRole[] = [
    UserRole.PROFESSOR,
    UserRole.STAFF,
    UserRole.SUPERUSER,
]

export default function DiaryPage() {
    const { data: userInfo, loading: loadingUser } = useUser()
    const canManageDiary = Boolean(
        userInfo?.role && ALLOWED_ROLES.includes(userInfo.role),
    )

    const { groups, loading: loadingGroups, error: errorGroups } = useGroups()
    const {
        data: subjects,
        loading: loadingSubjects,
        error: errorSubjects,
    } = useSubjects()
    const currentYear = new Date().getFullYear()
    const yearOptions = useMemo(
        () => [currentYear, currentYear - 1, currentYear - 2],
        [currentYear],
    )

    const [selectedGroupId, setSelectedGroupId] = useState<string>('')
    const [selectedSubjectId, setSelectedSubjectId] = useState<string>('')
    const [selectedBimester, setSelectedBimester] = useState<string>('4B')
    const [selectedYear, setSelectedYear] = useState<string>(
        String(currentYear),
    )

    // Attendance tab state
    const [selectedDate, setSelectedDate] = useState<string>(getTodayIso())
    const [attendanceDraft, setAttendanceDraft] = useState<
        Record<number, boolean>
    >({})
    const [savingAttendance, setSavingAttendance] = useState(false)

    const numericGroupId = selectedGroupId ? Number(selectedGroupId) : undefined
    const numericSubjectId = selectedSubjectId
        ? Number(selectedSubjectId)
        : undefined
    const numericYear = selectedYear ? Number(selectedYear) : undefined

    const {
        data: students,
        loading: loadingStudents,
        error: errorStudents,
    } = useStudents(canManageDiary, {
        compact: true,
        groupId: numericGroupId,
    })
    const {
        data: grades,
        loading: loadingGrades,
        createGrade,
        updateGrade,
        deleteGrade,
    } = useGrades(canManageDiary, {
        groupId: numericGroupId,
        subjectId: numericSubjectId,
        year: numericYear,
        bimester: selectedBimester || undefined,
    })
    const {
        data: presences,
        loading: loadingPresences,
        createPresence,
        updatePresence,
    } = usePresences(canManageDiary, {
        groupId: numericGroupId,
        date: selectedDate || undefined,
    })

    // Grade dialog state
    const [gradeDialogOpen, setGradeDialogOpen] = useState(false)
    const [editingStudent, setEditingStudent] = useState<StudentProps | null>(
        null,
    )
    const [editingGrade, setEditingGrade] = useState<GradeProps | null>(null)
    const [gradeInput, setGradeInput] = useState('')
    const [gradeFormError, setGradeFormError] = useState<string | null>(null)
    const [savingGrade, setSavingGrade] = useState(false)
    const [deletingGrade, setDeletingGrade] = useState<GradeProps | null>(null)

    useEffect(() => {
        if (!selectedGroupId && groups.length > 0) {
            setSelectedGroupId(String(groups[0].id))
        }
    }, [groups, selectedGroupId])

    useEffect(() => {
        if (!selectedSubjectId && subjects.length > 0) {
            setSelectedSubjectId(String(subjects[0].id))
        }
    }, [subjects, selectedSubjectId])

    const groupIdNum = selectedGroupId ? Number(selectedGroupId) : null
    const subjectIdNum = selectedSubjectId ? Number(selectedSubjectId) : null
    const yearNum = Number(selectedYear)

    const groupStudents = useMemo(() => {
        if (!groupIdNum) return []
        return students
            .filter((s) => s.group === groupIdNum)
            .sort((a, b) => a.full_name.localeCompare(b.full_name, 'pt-BR'))
    }, [students, groupIdNum])

    const gradeByStudent = useMemo(() => {
        const map = new Map<number, GradeProps>()
        if (!subjectIdNum) return map
        for (const grade of grades) {
            if (
                grade.subject === subjectIdNum &&
                grade.bimester === selectedBimester &&
                grade.year === yearNum
            ) {
                map.set(grade.student, grade)
            }
        }
        return map
    }, [grades, subjectIdNum, selectedBimester, yearNum])

    const presenceByStudentForDate = useMemo(() => {
        const map = new Map<
            number,
            { id: number; presence: boolean; date: string }
        >()
        for (const item of presences) {
            if (item.date === selectedDate) {
                map.set(item.student, item)
            }
        }
        return map
    }, [presences, selectedDate])

    // Sync attendance draft when group, date, or presences change
    useEffect(() => {
        const nextDraft: Record<number, boolean> = {}
        for (const student of groupStudents) {
            const existing = presenceByStudentForDate.get(student.id)
            nextDraft[student.id] = existing ? existing.presence : true
        }
        setAttendanceDraft(nextDraft)
    }, [groupStudents, presenceByStudentForDate])

    const gradeSummary = useMemo(() => {
        const values: number[] = []
        for (const student of groupStudents) {
            const g = gradeByStudent.get(student.id)
            if (g && typeof g.value === 'number') {
                values.push(g.value)
            }
        }
        const avg =
            values.length > 0
                ? values.reduce((acc, v) => acc + v, 0) / values.length
                : null
        return {
            evaluated: values.length,
            total: groupStudents.length,
            average: avg,
        }
    }, [groupStudents, gradeByStudent])

    const attendanceSummary = useMemo(() => {
        let presentCount = 0
        let absentCount = 0
        let savedCount = 0
        for (const student of groupStudents) {
            const isPresent = attendanceDraft[student.id] ?? true
            if (isPresent) presentCount += 1
            else absentCount += 1
            if (presenceByStudentForDate.has(student.id)) savedCount += 1
        }
        return { presentCount, absentCount, savedCount }
    }, [groupStudents, attendanceDraft, presenceByStudentForDate])

    const openGradeDialog = (student: StudentProps) => {
        const existing = gradeByStudent.get(student.id) ?? null
        setEditingStudent(student)
        setEditingGrade(existing)
        setGradeInput(existing ? existing.value.toFixed(1) : '')
        setGradeFormError(null)
        setGradeDialogOpen(true)
    }

    const handleSaveGrade = async () => {
        if (!editingStudent || !subjectIdNum) return
        const normalized = Number(gradeInput.trim().replace(',', '.'))
        const parsed = gradeValueSchema.safeParse(normalized)
        if (!parsed.success) {
            setGradeFormError(
                parsed.error.issues[0]?.message ?? 'Nota inválida.',
            )
            return
        }

        setSavingGrade(true)
        setGradeFormError(null)
        try {
            const rounded = Number(parsed.data.toFixed(1))
            if (editingGrade) {
                await updateGrade(editingGrade.id, { value: rounded })
                toast.success(
                    `Nota de ${editingStudent.full_name} atualizada para ${rounded.toFixed(1)}.`,
                )
            } else {
                await createGrade({
                    student: editingStudent.id,
                    subject: subjectIdNum,
                    year: yearNum,
                    bimester: selectedBimester,
                    value: rounded,
                })
                toast.success(
                    `Nota ${rounded.toFixed(1)} lançada para ${editingStudent.full_name}.`,
                )
            }
            setGradeDialogOpen(false)
        } catch {
            toast.error('Não foi possível salvar a nota. Tente novamente.')
        } finally {
            setSavingGrade(false)
        }
    }

    const handleConfirmDeleteGrade = async () => {
        if (!deletingGrade) return
        try {
            await deleteGrade(deletingGrade.id)
            toast.success('Nota removida com sucesso.')
        } catch {
            toast.error('Não foi possível remover a nota.')
        } finally {
            setDeletingGrade(null)
        }
    }

    const handleMarkAllPresent = () => {
        const allPresent: Record<number, boolean> = {}
        for (const student of groupStudents) {
            allPresent[student.id] = true
        }
        setAttendanceDraft(allPresent)
    }

    const handleSaveAttendance = async () => {
        if (groupStudents.length === 0) return
        setSavingAttendance(true)
        try {
            const operations: Promise<unknown>[] = []
            for (const student of groupStudents) {
                const desired = attendanceDraft[student.id] ?? true
                const existing = presenceByStudentForDate.get(student.id)
                if (existing) {
                    if (existing.presence !== desired) {
                        operations.push(
                            updatePresence(existing.id, { presence: desired }),
                        )
                    }
                } else {
                    operations.push(
                        createPresence({
                            student: student.id,
                            date: selectedDate,
                            presence: desired,
                        }),
                    )
                }
            }

            if (operations.length === 0) {
                toast.info('Nenhuma alteração de chamada para salvar.')
            } else {
                await Promise.all(operations)
                toast.success(
                    `Chamada de ${formatDateBr(selectedDate)} salva com sucesso.`,
                )
            }
        } catch {
            toast.error(
                'Não foi possível salvar todos os registros de chamada.',
            )
        } finally {
            setSavingAttendance(false)
        }
    }

    if (
        loadingUser ||
        (canManageDiary &&
            (loadingGroups ||
                loadingSubjects ||
                loadingStudents ||
                loadingGrades ||
                loadingPresences))
    ) {
        return <FullScreenLoading />
    }

    if (!canManageDiary) {
        return (
            <div className="space-y-6">
                <PageHeader
                    title="Diário de Classe"
                    description="Módulo restrito a professores, secretaria e direção."
                />
                <Card variant="institutional">
                    <CardContent className="flex flex-col items-start gap-4 py-8">
                        <p className="text-sm text-muted-foreground">
                            O lançamento de notas e o registro de chamada são
                            permitidos apenas para docentes e equipe da
                            secretaria. Para consultar seu boletim e frequência,
                            acesse o Histórico Acadêmico.
                        </p>
                        <Button asChild size="sm">
                            <Link href={NAVIGATION.ACADEMIC_RECORD}>
                                Ir para Histórico Acadêmico
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        )
    }

    const loadError = errorGroups || errorSubjects || errorStudents
    if (loadError) {
        return <FullScreenError error={loadError} />
    }

    const selectedGroupName =
        groups.find((g) => String(g.id) === selectedGroupId)?.full_name ??
        'Turma'
    const selectedSubjectName =
        subjects.find((s) => String(s.id) === selectedSubjectId)?.full_name ??
        'Disciplina'

    return (
        <div className="min-w-0 space-y-6">
            <PageHeader
                title="Diário de Classe"
                description="Lançamento bimestral de notas e registro diário de frequência por turma."
                actions={
                    <Button asChild variant="outline" size="sm">
                        <Link href={NAVIGATION.PERFORMANCE}>
                            Ver Desempenho da Turma
                        </Link>
                    </Button>
                }
            />

            <Tabs defaultValue="grades" className="space-y-5">
                <TabsList>
                    <TabsTrigger value="grades" className="gap-1.5">
                        <ClipboardEdit className="size-4" strokeWidth={1.75} />
                        <span>Lançamento de Notas</span>
                    </TabsTrigger>
                    <TabsTrigger value="attendance" className="gap-1.5">
                        <UserCheck className="size-4" strokeWidth={1.75} />
                        <span>Registro de Chamada</span>
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="grades" className="space-y-4">
                    <Card variant="institutional">
                        <CardHeader className="gap-4 border-b border-border/70 pb-4">
                            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <CardTitle className="text-base">
                                        {selectedGroupName} ·{' '}
                                        {selectedSubjectName}
                                    </CardTitle>
                                    <CardDescription className="tabular-nums">
                                        {gradeSummary.evaluated} de{' '}
                                        {gradeSummary.total} estudantes
                                        avaliados
                                        {gradeSummary.average !== null
                                            ? ` · Média da turma: ${gradeSummary.average.toFixed(1)}`
                                            : ''}
                                    </CardDescription>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="diary-grades-group">
                                        Turma
                                    </Label>
                                    <Select
                                        value={selectedGroupId}
                                        onValueChange={setSelectedGroupId}
                                    >
                                        <SelectTrigger id="diary-grades-group">
                                            <SelectValue placeholder="Selecione a turma" />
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

                                <div className="space-y-1.5">
                                    <Label htmlFor="diary-grades-subject">
                                        Disciplina
                                    </Label>
                                    <Select
                                        value={selectedSubjectId}
                                        onValueChange={setSelectedSubjectId}
                                    >
                                        <SelectTrigger id="diary-grades-subject">
                                            <SelectValue placeholder="Selecione a disciplina" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {subjects.map((subject) => (
                                                <SelectItem
                                                    key={subject.id}
                                                    value={String(subject.id)}
                                                >
                                                    {subject.full_name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="diary-grades-bimester">
                                        Bimestre
                                    </Label>
                                    <Select
                                        value={selectedBimester}
                                        onValueChange={setSelectedBimester}
                                    >
                                        <SelectTrigger id="diary-grades-bimester">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {BIMESTERS.map((bim) => (
                                                <SelectItem
                                                    key={bim.value}
                                                    value={bim.value}
                                                >
                                                    {bim.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="diary-grades-year">
                                        Ano Letivo
                                    </Label>
                                    <Select
                                        value={selectedYear}
                                        onValueChange={setSelectedYear}
                                    >
                                        <SelectTrigger id="diary-grades-year">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {yearOptions.map((year) => (
                                                <SelectItem
                                                    key={year}
                                                    value={String(year)}
                                                >
                                                    {year}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </CardHeader>

                        <CardContent className="overflow-x-auto pt-4">
                            {groupStudents.length === 0 ? (
                                <p className="py-10 text-center text-sm text-muted-foreground">
                                    Nenhum estudante matriculado nesta turma.
                                </p>
                            ) : (
                                <Table bordered>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-28">
                                                Matrícula
                                            </TableHead>
                                            <TableHead>Estudante</TableHead>
                                            <TableHead className="w-28 text-center">
                                                Nota
                                            </TableHead>
                                            <TableHead className="w-36">
                                                Situação
                                            </TableHead>
                                            <TableHead className="w-40 text-right">
                                                Ações
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {groupStudents.map((student) => {
                                            const grade = gradeByStudent.get(
                                                student.id,
                                            )
                                            const status = getGradeStatus(
                                                grade ? grade.value : null,
                                            )
                                            return (
                                                <TableRow key={student.id}>
                                                    <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                                                        {
                                                            student.registration_number
                                                        }
                                                    </TableCell>
                                                    <TableCell className="font-medium text-foreground">
                                                        <Link
                                                            href={`${NAVIGATION.ACADEMIC_RECORD}?studentId=${student.id}`}
                                                            className="hover:underline"
                                                        >
                                                            {student.full_name}
                                                        </Link>
                                                    </TableCell>
                                                    <TableCell className="text-center font-semibold tabular-nums">
                                                        {grade
                                                            ? grade.value.toFixed(
                                                                  1,
                                                              )
                                                            : '—'}
                                                    </TableCell>
                                                    <TableCell>
                                                        <span
                                                            className={`font-medium ${status.className}`}
                                                        >
                                                            {status.label}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="inline-flex items-center justify-end gap-1.5">
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                size="xs"
                                                                onClick={() =>
                                                                    openGradeDialog(
                                                                        student,
                                                                    )
                                                                }
                                                            >
                                                                {grade ? (
                                                                    <>
                                                                        <Pencil
                                                                            className="size-3.5"
                                                                            strokeWidth={
                                                                                1.75
                                                                            }
                                                                        />
                                                                        <span>
                                                                            Editar
                                                                        </span>
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <Plus
                                                                            className="size-3.5"
                                                                            strokeWidth={
                                                                                1.75
                                                                            }
                                                                        />
                                                                        <span>
                                                                            Lançar
                                                                        </span>
                                                                    </>
                                                                )}
                                                            </Button>
                                                            {grade && (
                                                                <Button
                                                                    type="button"
                                                                    variant="ghost"
                                                                    size="xs"
                                                                    aria-label={`Excluir nota de ${student.full_name}`}
                                                                    onClick={() =>
                                                                        setDeletingGrade(
                                                                            grade,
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
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        })}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="attendance" className="space-y-4">
                    <Card variant="institutional">
                        <CardHeader className="gap-4 border-b border-border/70 pb-4">
                            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                                <div className="min-w-0">
                                    <CardTitle className="text-base">
                                        Lista de Chamada · {selectedGroupName}
                                    </CardTitle>
                                    <CardDescription className="tabular-nums">
                                        Presentes:{' '}
                                        {attendanceSummary.presentCount} ·
                                        Faltas: {attendanceSummary.absentCount}{' '}
                                        · Salvos na data:{' '}
                                        {attendanceSummary.savedCount}/
                                        {groupStudents.length}
                                    </CardDescription>
                                </div>
                                <div className="flex shrink-0 flex-wrap items-center gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={handleMarkAllPresent}
                                        disabled={groupStudents.length === 0}
                                    >
                                        <CheckCheck
                                            className="size-4"
                                            strokeWidth={1.75}
                                        />
                                        <span>Marcar todos presentes</span>
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={() =>
                                            void handleSaveAttendance()
                                        }
                                        disabled={
                                            savingAttendance ||
                                            groupStudents.length === 0
                                        }
                                    >
                                        <Save
                                            className="size-4"
                                            strokeWidth={1.75}
                                        />
                                        <span>
                                            {savingAttendance
                                                ? 'Salvando...'
                                                : 'Salvar chamada'}
                                        </span>
                                    </Button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="diary-attendance-group">
                                        Turma
                                    </Label>
                                    <Select
                                        value={selectedGroupId}
                                        onValueChange={setSelectedGroupId}
                                    >
                                        <SelectTrigger id="diary-attendance-group">
                                            <SelectValue placeholder="Selecione a turma" />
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

                                <div className="space-y-1.5">
                                    <Label htmlFor="diary-attendance-date">
                                        Data da Aula
                                    </Label>
                                    <Input
                                        id="diary-attendance-date"
                                        type="date"
                                        value={selectedDate}
                                        onChange={(e) =>
                                            setSelectedDate(e.target.value)
                                        }
                                        className="tabular-nums"
                                    />
                                </div>
                            </div>
                        </CardHeader>

                        <CardContent className="overflow-x-auto pt-4">
                            {groupStudents.length === 0 ? (
                                <p className="py-10 text-center text-sm text-muted-foreground">
                                    Nenhum estudante matriculado nesta turma.
                                </p>
                            ) : (
                                <Table bordered>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-28">
                                                Matrícula
                                            </TableHead>
                                            <TableHead>Estudante</TableHead>
                                            <TableHead className="w-36">
                                                Situação
                                            </TableHead>
                                            <TableHead className="w-32 text-right">
                                                Presença
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {groupStudents.map((student) => {
                                            const isPresent =
                                                attendanceDraft[student.id] ??
                                                true
                                            return (
                                                <TableRow key={student.id}>
                                                    <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                                                        {
                                                            student.registration_number
                                                        }
                                                    </TableCell>
                                                    <TableCell className="font-medium text-foreground">
                                                        {student.full_name}
                                                    </TableCell>
                                                    <TableCell>
                                                        <span
                                                            className={
                                                                isPresent
                                                                    ? 'font-medium text-status-approved'
                                                                    : 'font-medium text-status-failed'
                                                            }
                                                        >
                                                            {isPresent
                                                                ? 'Presente'
                                                                : 'Falta'}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <Switch
                                                            checked={isPresent}
                                                            aria-label={`Presença de ${student.full_name}`}
                                                            onCheckedChange={(
                                                                checked,
                                                            ) =>
                                                                setAttendanceDraft(
                                                                    (prev) => ({
                                                                        ...prev,
                                                                        [student.id]:
                                                                            checked,
                                                                    }),
                                                                )
                                                            }
                                                        />
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        })}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {/* Grade create/edit dialog */}
            <Dialog open={gradeDialogOpen} onOpenChange={setGradeDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <BookCheck className="size-4" strokeWidth={1.75} />
                            <span>
                                {editingGrade ? 'Editar Nota' : 'Lançar Nota'}
                            </span>
                        </DialogTitle>
                        <DialogDescription>
                            {editingStudent?.full_name} · {selectedSubjectName}{' '}
                            ({selectedBimester} / {selectedYear})
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-3 py-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="grade-value-input">
                                Nota (0,0 a 10,0)
                            </Label>
                            <Input
                                id="grade-value-input"
                                type="number"
                                step="0.1"
                                min="0"
                                max="10"
                                placeholder="Ex.: 8.5"
                                value={gradeInput}
                                onChange={(e) => setGradeInput(e.target.value)}
                                className="tabular-nums"
                            />
                            {gradeFormError && (
                                <p className="text-xs text-destructive">
                                    {gradeFormError}
                                </p>
                            )}
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setGradeDialogOpen(false)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            onClick={() => void handleSaveGrade()}
                            disabled={savingGrade}
                        >
                            {savingGrade ? 'Salvando...' : 'Salvar nota'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete grade confirmation */}
            <AlertDialog
                open={Boolean(deletingGrade)}
                onOpenChange={(open) => {
                    if (!open) setDeletingGrade(null)
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Remover nota?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta ação excluirá permanentemente a nota lançada
                            para este estudante no bimestre selecionado.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => void handleConfirmDeleteGrade()}
                        >
                            Remover
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
