'use client'

import { Building2, CalendarClock, Plus, Trash2 } from 'lucide-react'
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
import { ROUTES } from '@/config'
import { useUser } from '@/hooks/useUser'
import { formatDateBr } from '@/lib/formatters'
import api from '@/services/api'
import type { ProfessorProps } from '@/types/professor'
import { UserRole } from '@/types/user'

interface RoomProps {
    id: number
    name: string
    room_type: string
    capacity: number
    description?: string
}

interface RoomReservationProps {
    id: number
    room: number
    room_details?: RoomProps
    reserved_by: number
    professor_name?: string
    purpose: string
    date: string
    start_time: string
    end_time: string
}

const ROOM_TYPE_LABELS: Record<string, string> = {
    CLASSROOM: 'Sala de Aula',
    LABORATORY: 'Laboratório',
    AUDITORIUM: 'Auditório',
    GYM: 'Ginásio',
    OTHER: 'Outro',
}

function getTodayIso(): string {
    return new Date().toISOString().split('T')[0]
}

export default function RoomsPage() {
    const { data: userInfo, loading: loadingUser } = useUser()
    const isStaff =
        userInfo?.role === UserRole.STAFF ||
        userInfo?.role === UserRole.SUPERUSER
    const canReserve = isStaff || userInfo?.role === UserRole.PROFESSOR

    const [rooms, setRooms] = useState<RoomProps[]>([])
    const [reservations, setReservations] = useState<RoomReservationProps[]>([])
    const [professors, setProfessors] = useState<ProfessorProps[]>([])
    const [loading, setLoading] = useState(true)

    // New reservation dialog
    const [resDialogOpen, setResDialogOpen] = useState(false)
    const [roomId, setRoomId] = useState('')
    const [professorId, setProfessorId] = useState('')
    const [resDate, setResDate] = useState(getTodayIso())
    const [startTime, setStartTime] = useState('08:00')
    const [endTime, setEndTime] = useState('09:30')
    const [purpose, setPurpose] = useState('')
    const [resError, setResError] = useState<string | null>(null)
    const [savingRes, setSavingRes] = useState(false)

    // New room dialog (STAFF)
    const [roomDialogOpen, setRoomDialogOpen] = useState(false)
    const [roomName, setRoomName] = useState('')
    const [roomType, setRoomType] = useState('LABORATORY')
    const [roomCapacity, setRoomCapacity] = useState('30')
    const [roomDesc, setRoomDesc] = useState('')
    const [savingRoom, setSavingRoom] = useState(false)

    const loadAll = useCallback(async () => {
        setLoading(true)
        try {
            const [roomsRes, resvRes] = await Promise.all([
                api.get<RoomProps[]>(ROUTES.ROOMS),
                api.get<RoomReservationProps[]>(ROUTES.ROOM_RESERVATIONS),
            ])
            const rList = Array.isArray(roomsRes.data) ? roomsRes.data : []
            setRooms(rList)
            setReservations(Array.isArray(resvRes.data) ? resvRes.data : [])
            if (isStaff) {
                const profRes = await api.get<ProfessorProps[]>(
                    ROUTES.PROFESSORS,
                )
                setProfessors(Array.isArray(profRes.data) ? profRes.data : [])
            }
        } catch {
            toast.error('Não foi possível carregar salas e reservas.')
        } finally {
            setLoading(false)
        }
    }, [isStaff])

    useEffect(() => {
        if (!loadingUser && canReserve) {
            void loadAll()
        } else if (!loadingUser) {
            setLoading(false)
        }
    }, [loadingUser, canReserve, loadAll])

    const handleCreateReservation = async () => {
        setResError(null)
        const resolvedProfId =
            userInfo?.role === UserRole.PROFESSOR
                ? (userInfo.profile_details as ProfessorProps | undefined)?.id
                : Number(professorId)

        if (!roomId || !resolvedProfId || !purpose.trim()) {
            setResError('Preencha sala, responsável pela reserva e finalidade.')
            return
        }
        if (endTime <= startTime) {
            setResError(
                'O horário de término deve ser posterior ao horário inicial.',
            )
            return
        }

        setSavingRes(true)
        try {
            await api.post(ROUTES.ROOM_RESERVATIONS, {
                room: Number(roomId),
                reserved_by: resolvedProfId,
                date: resDate,
                start_time: startTime,
                end_time: endTime,
                purpose: purpose.trim(),
            })
            toast.success('Reserva confirmada com sucesso.')
            setResDialogOpen(false)
            setPurpose('')
            void loadAll()
        } catch {
            setResError(
                'Conflito de horário: esta sala já possui uma reserva sobreposta neste período.',
            )
        } finally {
            setSavingRes(false)
        }
    }

    const handleDeleteReservation = async (id: number) => {
        try {
            await api.delete(`${ROUTES.ROOM_RESERVATIONS}${id}/`)
            toast.success('Reserva cancelada.')
            void loadAll()
        } catch {
            toast.error('Não foi possível cancelar a reserva.')
        }
    }

    const handleCreateRoom = async () => {
        if (!roomName.trim() || !roomCapacity) {
            toast.error('Informe nome e capacidade da sala.')
            return
        }
        setSavingRoom(true)
        try {
            await api.post(ROUTES.ROOMS, {
                name: roomName.trim(),
                room_type: roomType,
                capacity: Number(roomCapacity),
                description: roomDesc.trim(),
            })
            toast.success('Espaço cadastrado com sucesso.')
            setRoomDialogOpen(false)
            setRoomName('')
            setRoomDesc('')
            void loadAll()
        } catch {
            toast.error('Não foi possível cadastrar a sala.')
        } finally {
            setSavingRoom(false)
        }
    }

    if (loadingUser || loading) return <FullScreenLoading />

    if (!canReserve) {
        return (
            <div className="min-w-0 space-y-6">
                <PageHeader
                    title="Salas e Laboratórios"
                    description="Módulo restrito a professores, secretaria e direção."
                />
                <Card variant="institutional">
                    <CardContent className="py-8 text-sm text-muted-foreground">
                        A reserva de espaços físicos está disponível apenas para
                        docentes e equipe administrativa.
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
        <div className="min-w-0 space-y-6">
            <PageHeader
                title="Salas e Laboratórios"
                description="Agendamento de salas, laboratórios e auditórios com validação automática de conflito de horários."
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        {isStaff && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setRoomDialogOpen(true)}
                            >
                                <Building2 className="size-4" />
                                <span>Nova Sala</span>
                            </Button>
                        )}
                        <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                                setRoomId(rooms[0] ? String(rooms[0].id) : '')
                                setProfessorId(
                                    professors[0]
                                        ? String(professors[0].id)
                                        : '',
                                )
                                setResError(null)
                                setResDialogOpen(true)
                            }}
                        >
                            <Plus className="size-4" />
                            <span>Reservar Sala</span>
                        </Button>
                    </div>
                }
            />

            <Tabs defaultValue="reservations" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="reservations" className="gap-1.5">
                        <CalendarClock className="size-4" />
                        <span>Reservas ({reservations.length})</span>
                    </TabsTrigger>
                    <TabsTrigger value="rooms" className="gap-1.5">
                        <Building2 className="size-4" />
                        <span>Espaços ({rooms.length})</span>
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="reservations">
                    <Card variant="institutional">
                        <CardHeader>
                            <CardTitle className="text-base">
                                Agenda de Reservas
                            </CardTitle>
                            <CardDescription>
                                Reservas confirmadas ordenadas por data e
                                horário
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="overflow-x-auto">
                            {reservations.length === 0 ? (
                                <p className="py-8 text-center text-sm text-muted-foreground">
                                    Nenhuma reserva registrada.
                                </p>
                            ) : (
                                <Table bordered>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Espaço</TableHead>
                                            <TableHead className="w-32">
                                                Data
                                            </TableHead>
                                            <TableHead className="w-36">
                                                Horário
                                            </TableHead>
                                            <TableHead>Responsável</TableHead>
                                            <TableHead>Finalidade</TableHead>
                                            <TableHead className="w-20 text-right">
                                                Ação
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {reservations.map((resv) => (
                                            <TableRow key={resv.id}>
                                                <TableCell className="font-medium">
                                                    {resv.room_details?.name ??
                                                        `Sala #${resv.room}`}
                                                </TableCell>
                                                <TableCell className="tabular-nums">
                                                    {formatDateBr(resv.date)}
                                                </TableCell>
                                                <TableCell className="tabular-nums text-muted-foreground">
                                                    {resv.start_time.slice(
                                                        0,
                                                        5,
                                                    )}{' '}
                                                    –{' '}
                                                    {resv.end_time.slice(0, 5)}
                                                </TableCell>
                                                <TableCell>
                                                    {resv.professor_name ?? '—'}
                                                </TableCell>
                                                <TableCell className="whitespace-normal text-muted-foreground">
                                                    {resv.purpose}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="xs"
                                                        aria-label={`Cancelar reserva ${resv.id}`}
                                                        onClick={() =>
                                                            void handleDeleteReservation(
                                                                resv.id,
                                                            )
                                                        }
                                                        className="text-muted-foreground hover:text-destructive"
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="rooms">
                    <Card variant="institutional">
                        <CardHeader>
                            <CardTitle className="text-base">
                                Catálogo de Salas e Laboratórios
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="overflow-x-auto">
                            {rooms.length === 0 ? (
                                <p className="py-8 text-center text-sm text-muted-foreground">
                                    Nenhuma sala cadastrada.
                                </p>
                            ) : (
                                <Table bordered>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Nome</TableHead>
                                            <TableHead>Tipo</TableHead>
                                            <TableHead className="w-32 text-center">
                                                Capacidade
                                            </TableHead>
                                            <TableHead>Descrição</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {rooms.map((room) => (
                                            <TableRow key={room.id}>
                                                <TableCell className="font-medium">
                                                    {room.name}
                                                </TableCell>
                                                <TableCell>
                                                    {ROOM_TYPE_LABELS[
                                                        room.room_type
                                                    ] ?? room.room_type}
                                                </TableCell>
                                                <TableCell className="text-center tabular-nums">
                                                    {room.capacity} pessoas
                                                </TableCell>
                                                <TableCell className="whitespace-normal text-muted-foreground">
                                                    {room.description || '—'}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {/* Reservation dialog */}
            <Dialog open={resDialogOpen} onOpenChange={setResDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Nova Reserva de Espaço</DialogTitle>
                        <DialogDescription>
                            O sistema impede automaticamente reservas com
                            horários sobrepostos.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="space-y-1.5">
                            <Label>Sala / Laboratório</Label>
                            <Select value={roomId} onValueChange={setRoomId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecione" />
                                </SelectTrigger>
                                <SelectContent>
                                    {rooms.map((r) => (
                                        <SelectItem
                                            key={r.id}
                                            value={String(r.id)}
                                        >
                                            {r.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        {isStaff && (
                            <div className="space-y-1.5">
                                <Label>Professor Responsável</Label>
                                <Select
                                    value={professorId}
                                    onValueChange={setProfessorId}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecione" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {professors.map((p) => (
                                            <SelectItem
                                                key={p.id}
                                                value={String(p.id)}
                                            >
                                                {p.full_name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                        <div className="space-y-1.5">
                            <Label>Data</Label>
                            <Input
                                type="date"
                                value={resDate}
                                onChange={(e) => setResDate(e.target.value)}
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
                            <Label>Finalidade</Label>
                            <Input
                                placeholder="Ex.: Aula prática de óptica"
                                value={purpose}
                                onChange={(e) => setPurpose(e.target.value)}
                            />
                        </div>
                        {resError && (
                            <p className="text-xs text-destructive">
                                {resError}
                            </p>
                        )}
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setResDialogOpen(false)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            disabled={savingRes}
                            onClick={() => void handleCreateReservation()}
                        >
                            {savingRes ? 'Reservando...' : 'Confirmar reserva'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* New Room dialog */}
            <Dialog open={roomDialogOpen} onOpenChange={setRoomDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Cadastrar Sala / Laboratório</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="space-y-1.5">
                            <Label>Nome do Espaço</Label>
                            <Input
                                value={roomName}
                                onChange={(e) => setRoomName(e.target.value)}
                                placeholder="Ex.: Laboratório de Química"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label>Tipo</Label>
                                <Select
                                    value={roomType}
                                    onValueChange={setRoomType}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {Object.entries(ROOM_TYPE_LABELS).map(
                                            ([val, lbl]) => (
                                                <SelectItem
                                                    key={val}
                                                    value={val}
                                                >
                                                    {lbl}
                                                </SelectItem>
                                            ),
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label>Capacidade</Label>
                                <Input
                                    type="number"
                                    min="1"
                                    value={roomCapacity}
                                    onChange={(e) =>
                                        setRoomCapacity(e.target.value)
                                    }
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label>Descrição</Label>
                            <Input
                                value={roomDesc}
                                onChange={(e) => setRoomDesc(e.target.value)}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setRoomDialogOpen(false)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            disabled={savingRoom}
                            onClick={() => void handleCreateRoom()}
                        >
                            {savingRoom ? 'Salvando...' : 'Cadastrar'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
