'use client'

import {
    CalendarDays,
    LayoutGrid,
    MapPin,
    Pencil,
    Plus,
    Search,
    Trash2,
    UserCheck,
    Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { EventCard } from '@/components/EventCard'
import { FullScreenError } from '@/components/FullScreenError'
import { FullScreenLoading } from '@/components/FullScreenLoading'
import {
    AcademicCalendar,
    type SchoolCalendarEntry,
} from '@/components/school/AcademicCalendar'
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
import { Badge } from '@/components/ui/badge'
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
import { Textarea } from '@/components/ui/textarea'
import { ROUTES } from '@/config'
import { useAgenda } from '@/hooks/useAgenda'
import { useEvent } from '@/hooks/useEvent'
import { useUser } from '@/hooks/useUser'
import { formatDateBr } from '@/lib/formatters'
import { SCHOOL_INFO } from '@/lib/school'
import api from '@/services/api'
import type { EventParticipantProps, EventProps } from '@/types/event'
import { UserRole } from '@/types/user'

const eventSchema = z
    .object({
        title: z.string().trim().min(3, 'Informe um título para o evento.'),
        description: z.string().optional(),
        location: z.string().optional(),
        start_date: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe a data inicial.'),
        end_date: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe a data final.'),
        start_time: z.string().optional(),
        end_time: z.string().optional(),
        allow_registration: z.boolean(),
        max_participants: z.number().int().positive().nullable().optional(),
    })
    .refine((d) => d.end_date >= d.start_date, {
        message: 'A data final deve ser igual ou posterior à data inicial.',
        path: ['end_date'],
    })

function getTodayIso(): string {
    return new Date().toISOString().split('T')[0]
}

export default function EventsPage() {
    const { data: userInfo } = useUser()
    const { data, loading, error, refetch } = useEvent()
    const { data: agendaItems } = useAgenda()

    const isStaff =
        userInfo?.role === UserRole.STAFF ||
        userInfo?.role === UserRole.SUPERUSER
    const isStaffOrProfessor = isStaff || userInfo?.role === UserRole.PROFESSOR
    const isStudent = userInfo?.role === UserRole.STUDENT

    const [searchQuery, setSearchQuery] = useState('')
    const [selectedEvent, setSelectedEvent] = useState<EventProps | null>(null)
    const [participants, setParticipants] = useState<EventParticipantProps[]>(
        [],
    )
    const [loadingParticipants, setLoadingParticipants] = useState(false)
    const [registering, setRegistering] = useState(false)

    // Create / edit modal state
    const [formOpen, setFormOpen] = useState(false)
    const [editingEvent, setEditingEvent] = useState<EventProps | null>(null)
    const [deletingEvent, setDeletingEvent] = useState<EventProps | null>(null)
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [location, setLocation] = useState('')
    const [startDate, setStartDate] = useState(getTodayIso())
    const [endDate, setEndDate] = useState(getTodayIso())
    const [startTime, setStartTime] = useState('08:00')
    const [endTime, setEndTime] = useState('12:00')
    const [allowRegistration, setAllowRegistration] = useState(false)
    const [maxParticipants, setMaxParticipants] = useState('')
    const [formError, setFormError] = useState<string | null>(null)
    const [saving, setSaving] = useState(false)

    const filteredEvents = useMemo(() => {
        if (!searchQuery.trim()) return data
        const query = searchQuery.toLowerCase()
        return data.filter(
            (event) =>
                event.title.toLowerCase().includes(query) ||
                event.description?.toLowerCase().includes(query) ||
                event.location?.toLowerCase().includes(query),
        )
    }, [data, searchQuery])

    // Consolidated Academic Calendar: Events + Exams + Assignments + Holidays
    const calendarEntries = useMemo<SchoolCalendarEntry[]>(() => {
        const eventEntries: SchoolCalendarEntry[] = data.map((event) => ({
            id: `event-${event.id}`,
            title: event.title,
            startDate: event.start_date,
            endDate: event.end_date,
            time:
                event.start_time && event.end_time
                    ? `${event.start_time} - ${event.end_time}`
                    : event.start_time,
            location: event.location,
            description: event.description,
            category: 'event',
        }))

        const agendaEntries: SchoolCalendarEntry[] = agendaItems.map(
            (item) => ({
                id: `agenda-${item.id}`,
                title: item.subject_details?.short_name
                    ? `[${item.subject_details.short_name}] ${item.title}`
                    : item.title,
                startDate: item.date,
                time: item.time,
                description: item.description,
                category:
                    item.category === 'EXAM' ||
                    item.title.toLowerCase().includes('prova') ||
                    item.title.toLowerCase().includes('avaliação')
                        ? 'exam'
                        : item.category === 'HOLIDAY'
                          ? 'holiday'
                          : 'activity',
            }),
        )

        return [...eventEntries, ...agendaEntries]
    }, [data, agendaItems])

    const openEventDetails = async (event: EventProps) => {
        setSelectedEvent(event)
        setParticipants([])
        if (isStaffOrProfessor && event.allow_registration) {
            setLoadingParticipants(true)
            try {
                const url = ROUTES.EVENT_PARTICIPANTS.replace(
                    '{id}',
                    String(event.id),
                )
                const res = await api.get<EventParticipantProps[]>(url)
                setParticipants(Array.isArray(res.data) ? res.data : [])
            } catch {
                setParticipants([])
            } finally {
                setLoadingParticipants(false)
            }
        }
    }

    const handleRegister = async (event: EventProps) => {
        setRegistering(true)
        try {
            const url = ROUTES.EVENT_REGISTER.replace('{id}', String(event.id))
            await api.post(url)
            toast.success('Inscrição realizada com sucesso.')
            void refetch()
        } catch {
            toast.error(
                'Não foi possível realizar a inscrição (evento lotado ou indisponível).',
            )
        } finally {
            setRegistering(false)
        }
    }

    const handleUnregister = async (event: EventProps) => {
        setRegistering(true)
        try {
            const url = ROUTES.EVENT_UNREGISTER.replace(
                '{id}',
                String(event.id),
            )
            await api.post(url)
            toast.success('Inscrição cancelada.')
            void refetch()
        } catch {
            toast.error('Você não possui inscrição ativa neste evento.')
        } finally {
            setRegistering(false)
        }
    }

    const openCreateModal = () => {
        setEditingEvent(null)
        setTitle('')
        setDescription('')
        setLocation('')
        setStartDate(getTodayIso())
        setEndDate(getTodayIso())
        setStartTime('08:00')
        setEndTime('12:00')
        setAllowRegistration(false)
        setMaxParticipants('')
        setFormError(null)
        setFormOpen(true)
    }

    const openEditModal = (event: EventProps) => {
        setEditingEvent(event)
        setTitle(event.title)
        setDescription(event.description || '')
        setLocation(event.location || '')
        setStartDate(event.start_date)
        setEndDate(event.end_date || event.start_date)
        setStartTime(event.start_time?.slice(0, 5) || '')
        setEndTime(event.end_time?.slice(0, 5) || '')
        setAllowRegistration(Boolean(event.allow_registration))
        setMaxParticipants(
            event.max_participants ? String(event.max_participants) : '',
        )
        setFormError(null)
        setSelectedEvent(null)
        setFormOpen(true)
    }

    const handleSaveEvent = async () => {
        setFormError(null)
        const parsedMax = maxParticipants.trim()
            ? Number(maxParticipants.trim())
            : null
        const parsed = eventSchema.safeParse({
            title,
            description,
            location,
            start_date: startDate,
            end_date: endDate,
            start_time: startTime || undefined,
            end_time: endTime || undefined,
            allow_registration: allowRegistration,
            max_participants: Number.isNaN(parsedMax) ? null : parsedMax,
        })
        if (!parsed.success) {
            setFormError(parsed.error.issues[0]?.message ?? 'Dados inválidos.')
            return
        }

        setSaving(true)
        try {
            const payload = {
                ...parsed.data,
                start_time: parsed.data.start_time || null,
                end_time: parsed.data.end_time || null,
                max_participants: parsed.data.allow_registration
                    ? (parsed.data.max_participants ?? null)
                    : null,
            }
            if (editingEvent) {
                await api.patch(`${ROUTES.EVENTS}${editingEvent.id}/`, payload)
                toast.success('Evento atualizado com sucesso.')
            } else {
                await api.post(ROUTES.EVENTS, payload)
                toast.success('Evento criado com sucesso.')
            }
            setFormOpen(false)
            void refetch()
        } catch {
            setFormError('Não foi possível salvar o evento.')
        } finally {
            setSaving(false)
        }
    }

    const handleConfirmDelete = async () => {
        if (!deletingEvent) return
        try {
            await api.delete(`${ROUTES.EVENTS}${deletingEvent.id}/`)
            toast.success('Evento removido.')
            setSelectedEvent(null)
            void refetch()
        } catch {
            toast.error('Não foi possível excluir o evento.')
        } finally {
            setDeletingEvent(null)
        }
    }

    if (loading) return <FullScreenLoading />
    if (error) return <FullScreenError error={error} />

    return (
        <div className="min-w-0 space-y-6">
            <PageHeader
                eyebrow="Calendário Institucional"
                badge={`Ano Letivo ${SCHOOL_INFO.academicYear}`}
                title="Eventos e Calendário Acadêmico"
                description="Calendário unificado consolidando eventos, provas, entregas de trabalhos, feriados e inscrições escolares."
                actions={
                    isStaff ? (
                        <Button
                            type="button"
                            size="sm"
                            onClick={openCreateModal}
                        >
                            <Plus className="size-4" strokeWidth={1.75} />
                            <span>Novo Evento</span>
                        </Button>
                    ) : undefined
                }
            />

            <Tabs defaultValue="calendar">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <TabsList>
                        <TabsTrigger value="calendar">
                            <CalendarDays className="size-3.5" />
                            <span>Calendário Consolidado</span>
                        </TabsTrigger>
                        <TabsTrigger value="list">
                            <LayoutGrid className="size-3.5" />
                            <span>Eventos ({filteredEvents.length})</span>
                        </TabsTrigger>
                    </TabsList>

                    <div className="relative w-full sm:max-w-xs">
                        <Search
                            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                            strokeWidth={1.75}
                        />
                        <Input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Filtrar eventos por título ou local..."
                            className="bg-card pl-8"
                        />
                    </div>
                </div>

                <TabsContent value="calendar">
                    <AcademicCalendar
                        entries={calendarEntries}
                        emptyMessage="Nenhum evento ou atividade programada no calendário."
                    />
                </TabsContent>

                <TabsContent value="list">
                    {filteredEvents.length === 0 ? (
                        <Card variant="institutional">
                            <CardContent className="py-10 text-center text-sm text-muted-foreground">
                                Nenhum evento encontrado.
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            {filteredEvents.map((event) => (
                                <EventCard
                                    key={event.id}
                                    event={event}
                                    onClick={(ev) => void openEventDetails(ev)}
                                />
                            ))}
                        </div>
                    )}
                </TabsContent>
            </Tabs>

            {/* Event details + registration + participants */}
            <Dialog
                open={Boolean(selectedEvent)}
                onOpenChange={(open) => {
                    if (!open) setSelectedEvent(null)
                }}
            >
                <DialogContent className="sm:max-w-xl">
                    {selectedEvent && (
                        <>
                            <DialogHeader>
                                <Badge
                                    variant="institutional"
                                    className="mb-1 w-fit tabular-nums"
                                >
                                    {formatDateBr(selectedEvent.start_date)}
                                    {selectedEvent.end_date &&
                                    selectedEvent.end_date !==
                                        selectedEvent.start_date
                                        ? ` — ${formatDateBr(selectedEvent.end_date)}`
                                        : ''}
                                </Badge>
                                <DialogTitle className="font-serif text-xl">
                                    {selectedEvent.title}
                                </DialogTitle>
                                {selectedEvent.location && (
                                    <DialogDescription className="flex items-center gap-1.5 pt-1">
                                        <MapPin className="size-3.5 text-primary" />
                                        <span>{selectedEvent.location}</span>
                                    </DialogDescription>
                                )}
                            </DialogHeader>

                            <div className="space-y-4">
                                <p className="text-sm leading-relaxed text-foreground/90">
                                    {selectedEvent.description ||
                                        'Sem descrição adicional cadastrada.'}
                                </p>

                                {selectedEvent.allow_registration && (
                                    <div className="rounded-md border border-border/70 p-3.5 space-y-3">
                                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                                            <span className="inline-flex items-center gap-1.5 font-medium">
                                                <Users className="size-4 text-primary" />
                                                <span>Inscrições abertas</span>
                                            </span>
                                            <span className="tabular-nums text-xs text-muted-foreground">
                                                {selectedEvent.registrations_count ??
                                                    0}
                                                {selectedEvent.max_participants
                                                    ? ` / ${selectedEvent.max_participants} vagas`
                                                    : ' inscritos'}
                                            </span>
                                        </div>

                                        {isStudent && (
                                            <div className="flex flex-wrap gap-2">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    disabled={registering}
                                                    onClick={() =>
                                                        void handleRegister(
                                                            selectedEvent,
                                                        )
                                                    }
                                                >
                                                    <UserCheck className="size-4" />
                                                    <span>Inscrever-se</span>
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    disabled={registering}
                                                    onClick={() =>
                                                        void handleUnregister(
                                                            selectedEvent,
                                                        )
                                                    }
                                                >
                                                    Cancelar inscrição
                                                </Button>
                                            </div>
                                        )}

                                        {isStaffOrProfessor && (
                                            <div className="overflow-x-auto pt-1">
                                                {loadingParticipants ? (
                                                    <p className="text-xs text-muted-foreground">
                                                        Carregando lista de
                                                        inscritos...
                                                    </p>
                                                ) : participants.length ===
                                                  0 ? (
                                                    <p className="text-xs text-muted-foreground">
                                                        Nenhum estudante
                                                        inscrito até o momento.
                                                    </p>
                                                ) : (
                                                    <Table bordered>
                                                        <TableHeader>
                                                            <TableRow>
                                                                <TableHead>
                                                                    Matrícula
                                                                </TableHead>
                                                                <TableHead>
                                                                    Estudante
                                                                </TableHead>
                                                                <TableHead>
                                                                    Turma
                                                                </TableHead>
                                                            </TableRow>
                                                        </TableHeader>
                                                        <TableBody>
                                                            {participants.map(
                                                                (p) => (
                                                                    <TableRow
                                                                        key={
                                                                            p.id
                                                                        }
                                                                    >
                                                                        <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                                                                            {
                                                                                p.registration_number
                                                                            }
                                                                        </TableCell>
                                                                        <TableCell className="font-medium">
                                                                            {
                                                                                p.student_name
                                                                            }
                                                                        </TableCell>
                                                                        <TableCell className="text-muted-foreground">
                                                                            {p.group ||
                                                                                '—'}
                                                                        </TableCell>
                                                                    </TableRow>
                                                                ),
                                                            )}
                                                        </TableBody>
                                                    </Table>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {isStaff && (
                                <DialogFooter className="gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            openEditModal(selectedEvent)
                                        }
                                    >
                                        <Pencil className="size-3.5" />
                                        <span>Editar</span>
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        onClick={() =>
                                            setDeletingEvent(selectedEvent)
                                        }
                                    >
                                        <Trash2 className="size-3.5" />
                                        <span>Excluir</span>
                                    </Button>
                                </DialogFooter>
                            )}
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {/* Create / Edit Event Dialog */}
            <Dialog open={formOpen} onOpenChange={setFormOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            {editingEvent ? 'Editar Evento' : 'Novo Evento'}
                        </DialogTitle>
                        <DialogDescription>
                            Publique compromissos e eventos no calendário
                            escolar.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="ev-title">Título</Label>
                            <Input
                                id="ev-title"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="ev-location">Local</Label>
                            <Input
                                id="ev-location"
                                value={location}
                                onChange={(e) => setLocation(e.target.value)}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="ev-start-date">
                                    Data Inicial
                                </Label>
                                <Input
                                    id="ev-start-date"
                                    type="date"
                                    value={startDate}
                                    onChange={(e) =>
                                        setStartDate(e.target.value)
                                    }
                                    className="tabular-nums"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="ev-end-date">Data Final</Label>
                                <Input
                                    id="ev-end-date"
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="tabular-nums"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="ev-start-time">Início</Label>
                                <Input
                                    id="ev-start-time"
                                    type="time"
                                    value={startTime}
                                    onChange={(e) =>
                                        setStartTime(e.target.value)
                                    }
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="ev-end-time">Término</Label>
                                <Input
                                    id="ev-end-time"
                                    type="time"
                                    value={endTime}
                                    onChange={(e) => setEndTime(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="ev-desc">Descrição</Label>
                            <Textarea
                                id="ev-desc"
                                rows={3}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center justify-between rounded-md border border-border/70 px-3 py-2">
                            <Label htmlFor="ev-allow-reg" className="text-sm">
                                Permitir inscrição de estudantes
                            </Label>
                            <Switch
                                id="ev-allow-reg"
                                checked={allowRegistration}
                                onCheckedChange={setAllowRegistration}
                            />
                        </div>
                        {allowRegistration && (
                            <div className="space-y-1.5">
                                <Label htmlFor="ev-max">
                                    Limite de vagas (opcional)
                                </Label>
                                <Input
                                    id="ev-max"
                                    type="number"
                                    min="1"
                                    placeholder="Ex.: 100"
                                    value={maxParticipants}
                                    onChange={(e) =>
                                        setMaxParticipants(e.target.value)
                                    }
                                    className="tabular-nums"
                                />
                            </div>
                        )}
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
                            onClick={() => void handleSaveEvent()}
                            disabled={saving}
                        >
                            {saving ? 'Salvando...' : 'Salvar evento'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <AlertDialog
                open={Boolean(deletingEvent)}
                onOpenChange={(open) => {
                    if (!open) setDeletingEvent(null)
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Excluir evento?</AlertDialogTitle>
                        <AlertDialogDescription>
                            O evento &quot;{deletingEvent?.title}&quot; e suas
                            inscrições serão removidos permanentemente.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => void handleConfirmDelete()}
                        >
                            Excluir
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
