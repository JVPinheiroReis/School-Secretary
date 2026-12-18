'use client'

import { CalendarCheck, Plus, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { FullScreenLoading } from '@/components/FullScreenLoading'
import { PageHeader } from '@/components/school/PageHeader'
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
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { ROUTES } from '@/config'
import { useUser } from '@/hooks/useUser'
import { formatDateBr } from '@/lib/formatters'
import { getRoleLabel } from '@/lib/school'
import api from '@/services/api'
import { UserRole } from '@/types/user'

interface MeetingSlotProps {
    id: number
    host: number
    host_name: string
    host_role: string
    date: string
    start_time: string
    end_time: string
    location: string
    booked_by: number | null
    booked_by_name?: string | null
    student_name?: string | null
    topic: string
    status: 'AVAILABLE' | 'BOOKED' | 'CANCELLED'
}

function getTodayIso(): string {
    return new Date().toISOString().split('T')[0]
}

export default function MeetingsPage() {
    const { data: userInfo, loading: loadingUser } = useUser()
    const canPublish =
        userInfo?.role === UserRole.PROFESSOR ||
        userInfo?.role === UserRole.STAFF ||
        userInfo?.role === UserRole.SUPERUSER
    const isGuardian = userInfo?.role === UserRole.GUARDIAN

    const [slots, setSlots] = useState<MeetingSlotProps[]>([])
    const [loading, setLoading] = useState(true)

    // Create slot modal
    const [createOpen, setCreateOpen] = useState(false)
    const [date, setDate] = useState(getTodayIso())
    const [startTime, setStartTime] = useState('14:00')
    const [endTime, setEndTime] = useState('14:30')
    const [location, setLocation] = useState('Sala da Coordenação')
    const [savingSlot, setSavingSlot] = useState(false)

    // Book modal
    const [bookingSlot, setBookingSlot] = useState<MeetingSlotProps | null>(
        null,
    )
    const [topic, setTopic] = useState('')
    const [booking, setBooking] = useState(false)

    const fetchSlots = useCallback(async () => {
        setLoading(true)
        try {
            const res = await api.get<MeetingSlotProps[]>(ROUTES.MEETING_SLOTS)
            setSlots(Array.isArray(res.data) ? res.data : [])
        } catch {
            setSlots([])
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        if (!loadingUser) {
            void fetchSlots()
        }
    }, [loadingUser, fetchSlots])

    const handleCreateSlot = async () => {
        if (!date || endTime <= startTime) {
            toast.error('Informe data e horários válidos.')
            return
        }
        setSavingSlot(true)
        try {
            await api.post(ROUTES.MEETING_SLOTS, {
                date,
                start_time: startTime,
                end_time: endTime,
                location: location.trim() || 'Sala da Coordenação',
            })
            toast.success('Horário de atendimento disponibilizado.')
            setCreateOpen(false)
            void fetchSlots()
        } catch {
            toast.error('Não foi possível criar o horário.')
        } finally {
            setSavingSlot(false)
        }
    }

    const handleBook = async () => {
        if (!bookingSlot) return
        setBooking(true)
        try {
            await api.post(
                ROUTES.MEETING_SLOT_BOOK.replace(
                    '{id}',
                    String(bookingSlot.id),
                ),
                { topic: topic.trim() },
            )
            toast.success('Reunião agendada com sucesso.')
            setBookingSlot(null)
            setTopic('')
            void fetchSlots()
        } catch {
            toast.error('Este horário não está mais disponível.')
        } finally {
            setBooking(false)
        }
    }

    const handleCancel = async (id: number) => {
        try {
            await api.post(
                ROUTES.MEETING_SLOT_CANCEL.replace('{id}', String(id)),
            )
            toast.success('Agendamento cancelado.')
            void fetchSlots()
        } catch {
            toast.error('Não foi possível cancelar o agendamento.')
        }
    }

    if (loadingUser || loading) return <FullScreenLoading />

    return (
        <div className="min-w-0 space-y-6">
            <PageHeader
                title="Reuniões de Pais"
                description="Professores e coordenação disponibilizam horários e responsáveis reservam atendimentos individuais."
                actions={
                    canPublish ? (
                        <Button
                            type="button"
                            size="sm"
                            onClick={() => setCreateOpen(true)}
                        >
                            <Plus className="size-4" />
                            <span>Disponibilizar Horário</span>
                        </Button>
                    ) : undefined
                }
            />

            <Card variant="institutional">
                <CardHeader>
                    <CardTitle className="text-base">
                        Agenda de Atendimentos ({slots.length})
                    </CardTitle>
                    <CardDescription>
                        Horários disponíveis e reservas confirmadas
                    </CardDescription>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                    {slots.length === 0 ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            Nenhum horário de reunião disponível no momento.
                        </p>
                    ) : (
                        <Table bordered>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-28">Data</TableHead>
                                    <TableHead className="w-32">
                                        Horário
                                    </TableHead>
                                    <TableHead>Atendente</TableHead>
                                    <TableHead>Local</TableHead>
                                    <TableHead>Situação / Reserva</TableHead>
                                    <TableHead className="w-36 text-right">
                                        Ações
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {slots.map((slot) => {
                                    const isAvailable =
                                        slot.status === 'AVAILABLE'
                                    const canCancel =
                                        slot.status === 'BOOKED' &&
                                        (userInfo?.id === slot.booked_by ||
                                            userInfo?.id === slot.host ||
                                            userInfo?.role === UserRole.STAFF ||
                                            userInfo?.role ===
                                                UserRole.SUPERUSER)
                                    return (
                                        <TableRow key={slot.id}>
                                            <TableCell className="tabular-nums font-medium">
                                                {formatDateBr(slot.date)}
                                            </TableCell>
                                            <TableCell className="tabular-nums text-muted-foreground">
                                                {slot.start_time.slice(0, 5)} –{' '}
                                                {slot.end_time.slice(0, 5)}
                                            </TableCell>
                                            <TableCell>
                                                <p className="font-medium">
                                                    {slot.host_name}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {getRoleLabel(
                                                        slot.host_role,
                                                    )}
                                                </p>
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">
                                                {slot.location}
                                            </TableCell>
                                            <TableCell className="whitespace-normal">
                                                {isAvailable ? (
                                                    <span className="font-medium text-status-approved">
                                                        Disponível
                                                    </span>
                                                ) : (
                                                    <div>
                                                        <p className="font-medium text-status-info">
                                                            Reservado ·{' '}
                                                            {slot.booked_by_name ??
                                                                'Responsável'}
                                                        </p>
                                                        {slot.topic && (
                                                            <p className="text-xs text-muted-foreground">
                                                                {slot.topic}
                                                            </p>
                                                        )}
                                                    </div>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {isAvailable &&
                                                (isGuardian || canPublish) ? (
                                                    <Button
                                                        type="button"
                                                        size="xs"
                                                        onClick={() =>
                                                            setBookingSlot(slot)
                                                        }
                                                    >
                                                        <CalendarCheck className="size-3.5" />
                                                        <span>Agendar</span>
                                                    </Button>
                                                ) : canCancel ? (
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="xs"
                                                        onClick={() =>
                                                            void handleCancel(
                                                                slot.id,
                                                            )
                                                        }
                                                    >
                                                        <X className="size-3.5" />
                                                        <span>Cancelar</span>
                                                    </Button>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">
                                                        —
                                                    </span>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    )
                                })}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            {/* Create Slot Dialog */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Disponibilizar Horário</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="space-y-1.5">
                            <Label>Data</Label>
                            <Input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label>Início</Label>
                                <Input
                                    type="time"
                                    value={startTime}
                                    onChange={(e) =>
                                        setStartTime(e.target.value)
                                    }
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Término</Label>
                                <Input
                                    type="time"
                                    value={endTime}
                                    onChange={(e) => setEndTime(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label>Local / Link da Reunião</Label>
                            <Input
                                value={location}
                                onChange={(e) => setLocation(e.target.value)}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setCreateOpen(false)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            disabled={savingSlot}
                            onClick={() => void handleCreateSlot()}
                        >
                            {savingSlot ? 'Salvando...' : 'Publicar horário'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Book Slot Dialog */}
            <Dialog
                open={Boolean(bookingSlot)}
                onOpenChange={(open) => {
                    if (!open) setBookingSlot(null)
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Confirmar Agendamento</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <p className="text-sm text-muted-foreground">
                            {bookingSlot?.host_name} ·{' '}
                            {bookingSlot ? formatDateBr(bookingSlot.date) : ''}{' '}
                            ({bookingSlot?.start_time.slice(0, 5)} –{' '}
                            {bookingSlot?.end_time.slice(0, 5)})
                        </p>
                        <div className="space-y-1.5">
                            <Label>Assunto / Pauta (opcional)</Label>
                            <Textarea
                                rows={3}
                                placeholder="Ex.: Acompanhamento de desempenho em Matemática"
                                value={topic}
                                onChange={(e) => setTopic(e.target.value)}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setBookingSlot(null)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            disabled={booking}
                            onClick={() => void handleBook()}
                        >
                            {booking ? 'Agendando...' : 'Confirmar reserva'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
