'use client'

import type { ColumnDef } from '@tanstack/react-table'
import {
    CalendarDays,
    ExternalLink,
    FileUp,
    FolderCheck,
    Paperclip,
    Pencil,
    Plus,
    TableIcon,
    Trash2,
} from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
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
import { Card, CardContent } from '@/components/ui/card'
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
import { ROUTES } from '@/config'
import { useAgenda } from '@/hooks/useAgenda'
import { useSubjects } from '@/hooks/useSubjects'
import { useUser } from '@/hooks/useUser'
import { formatDateBr, getLocalDateIso } from '@/lib/formatters'
import { SCHOOL_INFO } from '@/lib/school'
import api from '@/services/api'
import type {
    AgendaCategory,
    AgendaItemProps,
    AssignmentSubmissionProps,
} from '@/types/agendaItem'
import { UserRole } from '@/types/user'

const CATEGORY_LABELS: Record<AgendaCategory, string> = {
    ACTIVITY: 'Atividade',
    EXAM: 'Prova',
    ASSIGNMENT: 'Trabalho',
    HOLIDAY: 'Feriado',
}

const agendaSchema = z.object({
    title: z.string().trim().min(3, 'Informe um título para a atividade.'),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe uma data válida.'),
    category: z.enum(['ACTIVITY', 'EXAM', 'ASSIGNMENT', 'HOLIDAY']),
    external_link: z
        .string()
        .trim()
        .refine(
            (val) => !val || /^https?:\/\//.test(val),
            'O link deve começar com http:// ou https://',
        ),
})

function getTodayIso(): string {
    return getLocalDateIso()
}

export default function AgendaPage() {
    const { data: userInfo } = useUser()
    const { data, loading, error, refetch } = useAgenda()
    const { data: subjects } = useSubjects()

    const canManageAgenda =
        userInfo?.role === UserRole.PROFESSOR ||
        userInfo?.role === UserRole.STAFF ||
        userInfo?.role === UserRole.SUPERUSER
    const isStudent = userInfo?.role === UserRole.STUDENT

    // Create / Edit agenda modal
    const [formOpen, setFormOpen] = useState(false)
    const [editingItem, setEditingItem] = useState<AgendaItemProps | null>(null)
    const [deletingItem, setDeletingItem] = useState<AgendaItemProps | null>(
        null,
    )
    const [title, setTitle] = useState('')
    const [subjectId, setSubjectId] = useState<string>('')
    const [category, setCategory] = useState<AgendaCategory>('ASSIGNMENT')
    const [date, setDate] = useState(getTodayIso())
    const [time, setTime] = useState('08:00')
    const [description, setDescription] = useState('')
    const [externalLink, setExternalLink] = useState('')
    const [attachmentFile, setAttachmentFile] = useState<File | null>(null)
    const [formError, setFormError] = useState<string | null>(null)
    const [saving, setSaving] = useState(false)

    // Submissions modal
    const [submissionTarget, setSubmissionTarget] =
        useState<AgendaItemProps | null>(null)
    const [submissions, setSubmissions] = useState<AssignmentSubmissionProps[]>(
        [],
    )
    const [loadingSubmissions, setLoadingSubmissions] = useState(false)
    const [subLink, setSubLink] = useState('')
    const [subNotes, setSubNotes] = useState('')
    const [subFile, setSubFile] = useState<File | null>(null)
    const [savingSub, setSavingSub] = useState(false)
    const [gradingDraft, setGradingDraft] = useState<
        Record<number, { score: string; feedback: string }>
    >({})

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
                category:
                    item.category === 'EXAM' ||
                    item.title.toLowerCase().includes('prova')
                        ? 'exam'
                        : item.category === 'HOLIDAY'
                          ? 'holiday'
                          : 'activity',
            })),
        [data],
    )

    const openCreateModal = () => {
        setEditingItem(null)
        setTitle('')
        setSubjectId(subjects[0] ? String(subjects[0].id) : '')
        setCategory('ASSIGNMENT')
        setDate(getTodayIso())
        setTime('08:00')
        setDescription('')
        setExternalLink('')
        setAttachmentFile(null)
        setFormError(null)
        setFormOpen(true)
    }

    const openEditModal = useCallback((item: AgendaItemProps) => {
        setEditingItem(item)
        setTitle(item.title)
        setSubjectId(item.subject ? String(item.subject) : '')
        setCategory(item.category ?? 'ACTIVITY')
        setDate(item.date)
        setTime(item.time?.slice(0, 5) || '')
        setDescription(item.description || '')
        setExternalLink(item.external_link || '')
        setAttachmentFile(null)
        setFormError(null)
        setFormOpen(true)
    }, [])

    const handleSaveAgenda = async () => {
        setFormError(null)
        const parsed = agendaSchema.safeParse({
            title,
            date,
            category,
            external_link: externalLink,
        })
        if (!parsed.success) {
            setFormError(parsed.error.issues[0]?.message ?? 'Dados inválidos.')
            return
        }

        setSaving(true)
        try {
            const formData = new FormData()
            formData.append('title', parsed.data.title)
            formData.append('category', parsed.data.category)
            formData.append('date', parsed.data.date)
            if (subjectId) formData.append('subject', subjectId)
            if (time) formData.append('time', time)
            formData.append('description', description)
            formData.append('external_link', parsed.data.external_link)
            if (attachmentFile) {
                formData.append('attachment', attachmentFile)
            }

            if (editingItem) {
                await api.patch(
                    `${ROUTES.AGENDA}${editingItem.id}/`,
                    formData,
                    {
                        headers: { 'Content-Type': 'multipart/form-data' },
                    },
                )
                toast.success('Atividade atualizada com sucesso.')
            } else {
                await api.post(ROUTES.AGENDA, formData, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                })
                toast.success('Atividade criada na agenda.')
            }
            setFormOpen(false)
            void refetch()
        } catch {
            setFormError('Não foi possível salvar a atividade.')
        } finally {
            setSaving(false)
        }
    }

    const handleConfirmDelete = async () => {
        if (!deletingItem) return
        try {
            await api.delete(`${ROUTES.AGENDA}${deletingItem.id}/`)
            toast.success('Atividade removida.')
            void refetch()
        } catch {
            toast.error('Não foi possível remover a atividade.')
        } finally {
            setDeletingItem(null)
        }
    }

    const openSubmissionsModal = useCallback(async (item: AgendaItemProps) => {
        setSubmissionTarget(item)
        setSubLink('')
        setSubNotes('')
        setSubFile(null)
        setLoadingSubmissions(true)
        try {
            const res = await api.get<AssignmentSubmissionProps[]>(
                `${ROUTES.SUBMISSIONS}?agenda_item=${item.id}`,
            )
            const list = Array.isArray(res.data) ? res.data : []
            setSubmissions(list)
            const draft: Record<number, { score: string; feedback: string }> =
                {}
            for (const sub of list) {
                draft[sub.id] = {
                    score: sub.score !== null ? String(sub.score) : '',
                    feedback: sub.feedback || '',
                }
            }
            setGradingDraft(draft)
        } catch {
            setSubmissions([])
        } finally {
            setLoadingSubmissions(false)
        }
    }, [])

    const handleStudentSubmit = async () => {
        if (!submissionTarget) return
        if (!subFile && !subLink.trim() && !subNotes.trim()) {
            toast.error(
                'Anexe um arquivo, informe um link ou escreva uma nota.',
            )
            return
        }
        setSavingSub(true)
        try {
            const formData = new FormData()
            formData.append('agenda_item', String(submissionTarget.id))
            if (subLink.trim()) formData.append('link', subLink.trim())
            if (subNotes.trim()) formData.append('notes', subNotes.trim())
            if (subFile) formData.append('file', subFile)

            await api.post(ROUTES.SUBMISSIONS, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            })
            toast.success('Trabalho entregue com sucesso.')
            setSubLink('')
            setSubNotes('')
            setSubFile(null)
            const res = await api.get<AssignmentSubmissionProps[]>(
                `${ROUTES.SUBMISSIONS}?agenda_item=${submissionTarget.id}`,
            )
            setSubmissions(Array.isArray(res.data) ? res.data : [])
            void refetch()
        } catch {
            toast.error('Não foi possível enviar sua entrega.')
        } finally {
            setSavingSub(false)
        }
    }

    const handleGradeSubmission = async (subId: number) => {
        const draft = gradingDraft[subId]
        if (!draft) return
        const scoreNum = draft.score.trim()
            ? Number(draft.score.replace(',', '.'))
            : null
        if (
            scoreNum !== null &&
            (Number.isNaN(scoreNum) || scoreNum < 0 || scoreNum > 10)
        ) {
            toast.error('A nota deve estar entre 0 e 10.')
            return
        }
        try {
            await api.patch(`${ROUTES.SUBMISSIONS}${subId}/`, {
                score: scoreNum,
                feedback: draft.feedback,
                status: 'GRADED',
            })
            toast.success('Avaliação da entrega salva.')
            if (submissionTarget) {
                void openSubmissionsModal(submissionTarget)
            }
        } catch {
            toast.error('Não foi possível salvar a avaliação.')
        }
    }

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
                    <div className="max-w-sm whitespace-normal space-y-1">
                        <p className="font-medium text-foreground">
                            {row.original.title}
                        </p>
                        {row.original.description && (
                            <p className="line-clamp-2 text-xs text-muted-foreground">
                                {row.original.description}
                            </p>
                        )}
                        <div className="flex flex-wrap items-center gap-3 text-xs">
                            {row.original.attachment && (
                                <a
                                    href={row.original.attachment}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                                >
                                    <Paperclip className="size-3" />
                                    <span>Enunciado (PDF/Arquivo)</span>
                                </a>
                            )}
                            {row.original.external_link && (
                                <a
                                    href={row.original.external_link}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                                >
                                    <ExternalLink className="size-3" />
                                    <span>Material externo</span>
                                </a>
                            )}
                        </div>
                    </div>
                ),
            },
            {
                id: 'category',
                header: 'Tipo',
                cell: ({ row }) => (
                    <span className="text-muted-foreground">
                        {CATEGORY_LABELS[row.original.category ?? 'ACTIVITY']}
                    </span>
                ),
            },
            {
                id: 'subject',
                accessorFn: (row) => row.subject_details?.full_name ?? 'Geral',
                header: 'Disciplina',
                cell: ({ row }) => (
                    <span className="font-medium text-foreground">
                        {row.original.subject_details?.full_name || 'Geral'}
                    </span>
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
                        {formatDateBr(row.original.date)}
                    </span>
                ),
            },
            {
                id: 'actions',
                header: 'Entregas / Ações',
                cell: ({ row }) => (
                    <div className="inline-flex items-center gap-1.5">
                        {(isStudent || canManageAgenda) && (
                            <Button
                                type="button"
                                variant="outline"
                                size="xs"
                                onClick={() =>
                                    void openSubmissionsModal(row.original)
                                }
                            >
                                {isStudent ? (
                                    <>
                                        <FileUp className="size-3.5" />
                                        <span>Entregar</span>
                                    </>
                                ) : (
                                    <>
                                        <FolderCheck className="size-3.5" />
                                        <span>
                                            Entregas (
                                            {row.original.submissions_count ??
                                                0}
                                            )
                                        </span>
                                    </>
                                )}
                            </Button>
                        )}
                        {canManageAgenda && (
                            <>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    aria-label={`Editar ${row.original.title}`}
                                    onClick={() => openEditModal(row.original)}
                                >
                                    <Pencil className="size-3.5" />
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    aria-label={`Excluir ${row.original.title}`}
                                    onClick={() =>
                                        setDeletingItem(row.original)
                                    }
                                    className="text-muted-foreground hover:text-destructive"
                                >
                                    <Trash2 className="size-3.5" />
                                </Button>
                            </>
                        )}
                    </div>
                ),
            },
        ],
        [canManageAgenda, isStudent, openEditModal, openSubmissionsModal],
    )

    if (loading) return <FullScreenLoading />
    if (error) return <FullScreenError error={error} />

    return (
        <div className="min-w-0 space-y-6">
            <PageHeader
                eyebrow="Acadêmico"
                badge={`${SCHOOL_INFO.academicYear} · ${SCHOOL_INFO.currentTerm}`}
                title="Atividades e Agenda"
                description="Provas, entregas de trabalhos com anexos e compromissos pedagógicos por disciplina."
                actions={
                    canManageAgenda ? (
                        <Button
                            type="button"
                            size="sm"
                            onClick={openCreateModal}
                        >
                            <Plus className="size-4" strokeWidth={1.75} />
                            <span>Nova Atividade</span>
                        </Button>
                    ) : undefined
                }
            />

            <Tabs defaultValue="table">
                <TabsList>
                    <TabsTrigger value="table">
                        <TableIcon className="size-3.5" />
                        <span>Lista ({data.length})</span>
                    </TabsTrigger>
                    <TabsTrigger value="calendar">
                        <CalendarDays className="size-3.5" />
                        <span>Calendário</span>
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="table">
                    <Card variant="institutional">
                        <CardContent className="overflow-x-auto pt-4">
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

            {/* Create/Edit Agenda Item */}
            <Dialog open={formOpen} onOpenChange={setFormOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            {editingItem
                                ? 'Editar Atividade'
                                : 'Nova Atividade na Agenda'}
                        </DialogTitle>
                        <DialogDescription>
                            Anexe enunciados ou links para orientar os
                            estudantes.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="ag-title">Título</Label>
                            <Input
                                id="ag-title"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="ag-category">Tipo</Label>
                                <Select
                                    value={category}
                                    onValueChange={(v) =>
                                        setCategory(v as AgendaCategory)
                                    }
                                >
                                    <SelectTrigger id="ag-category">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="ASSIGNMENT">
                                            Trabalho
                                        </SelectItem>
                                        <SelectItem value="EXAM">
                                            Prova
                                        </SelectItem>
                                        <SelectItem value="ACTIVITY">
                                            Atividade
                                        </SelectItem>
                                        <SelectItem value="HOLIDAY">
                                            Feriado
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="ag-subject">Disciplina</Label>
                                <Select
                                    value={subjectId}
                                    onValueChange={setSubjectId}
                                >
                                    <SelectTrigger id="ag-subject">
                                        <SelectValue placeholder="Geral" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {subjects.map((s) => (
                                            <SelectItem
                                                key={s.id}
                                                value={String(s.id)}
                                            >
                                                {s.full_name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="ag-date">Data</Label>
                                <Input
                                    id="ag-date"
                                    type="date"
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="ag-time">Horário</Label>
                                <Input
                                    id="ag-time"
                                    type="time"
                                    value={time}
                                    onChange={(e) => setTime(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="ag-desc">Orientações</Label>
                            <Textarea
                                id="ag-desc"
                                rows={3}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="ag-link">
                                Link do enunciado / referência (opcional)
                            </Label>
                            <Input
                                id="ag-link"
                                type="url"
                                placeholder="https://..."
                                value={externalLink}
                                onChange={(e) =>
                                    setExternalLink(e.target.value)
                                }
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="ag-file">
                                Anexo PDF ou documento (opcional)
                            </Label>
                            <Input
                                id="ag-file"
                                type="file"
                                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                                onChange={(e) =>
                                    setAttachmentFile(
                                        e.target.files?.[0] ?? null,
                                    )
                                }
                            />
                        </div>
                        {formError && (
                            <p className="text-xs text-destructive">
                                {formError}
                            </p>
                        )}
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setFormOpen(false)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            onClick={() => void handleSaveAgenda()}
                            disabled={saving}
                        >
                            {saving ? 'Salvando...' : 'Salvar'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Submissions Dialog (Student upload or Professor grading) */}
            <Dialog
                open={Boolean(submissionTarget)}
                onOpenChange={(open) => {
                    if (!open) setSubmissionTarget(null)
                }}
            >
                <DialogContent className="sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>
                            Entregas · {submissionTarget?.title}
                        </DialogTitle>
                        <DialogDescription>
                            {isStudent
                                ? 'Envie o arquivo ou link do seu trabalho para avaliação docente.'
                                : 'Acompanhe as entregas dos estudantes e registre nota e retorno.'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        {isStudent && (
                            <div className="space-y-3 rounded-md border border-border/70 p-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="sub-link">
                                        Link do trabalho (Drive, GitHub, etc.)
                                    </Label>
                                    <Input
                                        id="sub-link"
                                        type="url"
                                        placeholder="https://..."
                                        value={subLink}
                                        onChange={(e) =>
                                            setSubLink(e.target.value)
                                        }
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="sub-file">
                                        Arquivo (PDF, imagem ou documento)
                                    </Label>
                                    <Input
                                        id="sub-file"
                                        type="file"
                                        onChange={(e) =>
                                            setSubFile(
                                                e.target.files?.[0] ?? null,
                                            )
                                        }
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="sub-notes">
                                        Observações
                                    </Label>
                                    <Textarea
                                        id="sub-notes"
                                        rows={2}
                                        value={subNotes}
                                        onChange={(e) =>
                                            setSubNotes(e.target.value)
                                        }
                                    />
                                </div>
                                <Button
                                    type="button"
                                    size="sm"
                                    disabled={savingSub}
                                    onClick={() => void handleStudentSubmit()}
                                >
                                    {savingSub
                                        ? 'Enviando...'
                                        : 'Enviar entrega'}
                                </Button>
                            </div>
                        )}

                        <div className="overflow-x-auto">
                            {loadingSubmissions ? (
                                <p className="py-4 text-sm text-muted-foreground">
                                    Carregando entregas...
                                </p>
                            ) : submissions.length === 0 ? (
                                <p className="py-4 text-center text-sm text-muted-foreground">
                                    Nenhuma entrega registrada até o momento.
                                </p>
                            ) : (
                                <Table bordered>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Estudante</TableHead>
                                            <TableHead>Entrega</TableHead>
                                            <TableHead className="w-28">
                                                Nota
                                            </TableHead>
                                            <TableHead>Retorno</TableHead>
                                            {canManageAgenda && (
                                                <TableHead className="w-24 text-right">
                                                    Ação
                                                </TableHead>
                                            )}
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {submissions.map((sub) => (
                                            <TableRow key={sub.id}>
                                                <TableCell className="font-medium">
                                                    {sub.student_name ??
                                                        `Aluno #${sub.student}`}
                                                </TableCell>
                                                <TableCell className="whitespace-normal text-xs space-y-1">
                                                    {sub.link && (
                                                        <a
                                                            href={sub.link}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="block text-primary hover:underline"
                                                        >
                                                            Abrir link enviado
                                                        </a>
                                                    )}
                                                    {sub.file && (
                                                        <a
                                                            href={sub.file}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="block text-primary hover:underline"
                                                        >
                                                            Baixar anexo
                                                        </a>
                                                    )}
                                                    {sub.notes && (
                                                        <p className="text-muted-foreground">
                                                            {sub.notes}
                                                        </p>
                                                    )}
                                                </TableCell>
                                                <TableCell className="tabular-nums">
                                                    {canManageAgenda ? (
                                                        <Input
                                                            type="number"
                                                            step="0.1"
                                                            min="0"
                                                            max="10"
                                                            className="h-8 w-20 tabular-nums"
                                                            value={
                                                                gradingDraft[
                                                                    sub.id
                                                                ]?.score ?? ''
                                                            }
                                                            onChange={(e) =>
                                                                setGradingDraft(
                                                                    (prev) => ({
                                                                        ...prev,
                                                                        [sub.id]:
                                                                            {
                                                                                score: e
                                                                                    .target
                                                                                    .value,
                                                                                feedback:
                                                                                    prev[
                                                                                        sub
                                                                                            .id
                                                                                    ]
                                                                                        ?.feedback ??
                                                                                    '',
                                                                            },
                                                                    }),
                                                                )
                                                            }
                                                        />
                                                    ) : sub.score !== null ? (
                                                        sub.score.toFixed(1)
                                                    ) : (
                                                        '—'
                                                    )}
                                                </TableCell>
                                                <TableCell className="whitespace-normal">
                                                    {canManageAgenda ? (
                                                        <Input
                                                            className="h-8"
                                                            placeholder="Comentário..."
                                                            value={
                                                                gradingDraft[
                                                                    sub.id
                                                                ]?.feedback ??
                                                                ''
                                                            }
                                                            onChange={(e) =>
                                                                setGradingDraft(
                                                                    (prev) => ({
                                                                        ...prev,
                                                                        [sub.id]:
                                                                            {
                                                                                score:
                                                                                    prev[
                                                                                        sub
                                                                                            .id
                                                                                    ]
                                                                                        ?.score ??
                                                                                    '',
                                                                                feedback:
                                                                                    e
                                                                                        .target
                                                                                        .value,
                                                                            },
                                                                    }),
                                                                )
                                                            }
                                                        />
                                                    ) : (
                                                        sub.feedback || '—'
                                                    )}
                                                </TableCell>
                                                {canManageAgenda && (
                                                    <TableCell className="text-right">
                                                        <Button
                                                            type="button"
                                                            size="xs"
                                                            onClick={() =>
                                                                void handleGradeSubmission(
                                                                    sub.id,
                                                                )
                                                            }
                                                        >
                                                            Salvar
                                                        </Button>
                                                    </TableCell>
                                                )}
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            <AlertDialog
                open={Boolean(deletingItem)}
                onOpenChange={(open) => {
                    if (!open) setDeletingItem(null)
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Remover atividade?</AlertDialogTitle>
                        <AlertDialogDescription>
                            A atividade &quot;{deletingItem?.title}&quot; será
                            excluída da agenda.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => void handleConfirmDelete()}
                        >
                            Remover
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
