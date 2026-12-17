'use client'

import { CalendarDays, LayoutGrid, MapPin, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { EventCard } from '@/components/EventCard'
import { FullScreenError } from '@/components/FullScreenError'
import { FullScreenLoading } from '@/components/FullScreenLoading'
import {
    AcademicCalendar,
    type SchoolCalendarEntry,
} from '@/components/school/AcademicCalendar'
import { PageHeader } from '@/components/school/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useEvent } from '@/hooks/useEvent'
import { SCHOOL_INFO } from '@/lib/school'
import type { EventProps } from '@/types/event'

export default function EventsPage() {
    const { data, loading, error } = useEvent()
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedEvent, setSelectedEvent] = useState<EventProps | null>(null)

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

    const calendarEntries = useMemo<SchoolCalendarEntry[]>(
        () =>
            data.map((event) => ({
                id: event.id,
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
            })),
        [data],
    )

    if (loading) return <FullScreenLoading />
    if (error) return <FullScreenError error={error} />

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Calendário Institucional"
                badge={`Ano Letivo ${SCHOOL_INFO.academicYear}`}
                title="Eventos e Calendário"
                description="Consulte reuniões pedagógicas, datas comemorativas, feiras e demais compromissos da escola."
            />

            {!data || data.length === 0 ? (
                <Card variant="institutional">
                    <CardContent className="py-10 text-center text-sm text-muted-foreground">
                        Nenhum evento encontrado.
                    </CardContent>
                </Card>
            ) : (
                <Tabs defaultValue="calendar">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <TabsList>
                            <TabsTrigger value="calendar">
                                <CalendarDays className="size-3.5" />
                                <span>Calendário</span>
                            </TabsTrigger>
                            <TabsTrigger value="list">
                                <LayoutGrid className="size-3.5" />
                                <span>Lista ({filteredEvents.length})</span>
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
                            emptyMessage="Nenhum evento programado no calendário."
                        />
                    </TabsContent>

                    <TabsContent value="list">
                        {filteredEvents.length === 0 ? (
                            <Card variant="institutional">
                                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                                    Nenhum evento corresponde à busca informada.
                                </CardContent>
                            </Card>
                        ) : (
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                {filteredEvents.map((event) => (
                                    <EventCard
                                        key={event.id}
                                        event={event}
                                        onClick={(ev) => setSelectedEvent(ev)}
                                    />
                                ))}
                            </div>
                        )}
                    </TabsContent>
                </Tabs>
            )}

            <Dialog
                open={Boolean(selectedEvent)}
                onOpenChange={(open) => {
                    if (!open) setSelectedEvent(null)
                }}
            >
                <DialogContent className="sm:max-w-lg">
                    {selectedEvent && (
                        <>
                            <DialogHeader>
                                <Badge
                                    variant="institutional"
                                    className="mb-1 w-fit tabular-nums"
                                >
                                    {selectedEvent.start_date}
                                    {selectedEvent.end_date
                                        ? ` — ${selectedEvent.end_date}`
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
                            <p className="text-sm leading-relaxed text-foreground/90">
                                {selectedEvent.description ||
                                    'Sem descrição adicional cadastrada.'}
                            </p>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    )
}
