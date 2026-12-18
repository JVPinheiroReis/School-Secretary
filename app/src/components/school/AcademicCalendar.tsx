'use client'

import '@schedule-x/theme-default/dist/index.css'
import 'temporal-polyfill/global'
import {
    type CalendarEventExternal,
    createViewDay,
    createViewList,
    createViewMonthGrid,
    createViewWeek,
} from '@schedule-x/calendar'
import { ScheduleXCalendar, useNextCalendarApp } from '@schedule-x/react'
import { Calendar as CalendarIcon, Clock, MapPin } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useEffect, useMemo, useState } from 'react'
import { Temporal } from 'temporal-polyfill'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export interface SchoolCalendarEntry {
    id: string | number
    title: string
    startDate: string
    endDate?: string
    time?: string
    location?: string
    description?: string
    category?: 'event' | 'activity' | 'exam' | 'holiday'
}

interface AcademicCalendarProps {
    entries: SchoolCalendarEntry[]
    emptyMessage?: string
}

function parseDatePart(raw?: string): string | null {
    if (!raw) return null
    const match = raw.trim().match(/^(\d{4}-\d{2}-\d{2})/)
    if (match) return match[1]
    const parsed = new Date(raw)
    if (Number.isNaN(parsed.getTime())) return null
    return parsed.toISOString().slice(0, 10)
}

function toScheduleXEvents(
    entries: SchoolCalendarEntry[],
): CalendarEventExternal[] {
    const events: CalendarEventExternal[] = []
    for (const entry of entries) {
        const startStr = parseDatePart(entry.startDate)
        if (!startStr) continue
        const endStr = parseDatePart(entry.endDate) || startStr

        try {
            const startDate = Temporal.PlainDate.from(startStr)
            let endDate = Temporal.PlainDate.from(endStr)
            if (Temporal.PlainDate.compare(endDate, startDate) < 0) {
                endDate = startDate
            }

            events.push({
                id: String(entry.id),
                title: entry.title,
                start: startDate,
                end: endDate,
                location: entry.location,
                description: entry.description,
                calendarId: entry.category ?? 'event',
            })
        } catch {
            // Ignora registros com data inválida sem quebrar o calendário
        }
    }
    return events
}

const categoryLabels: Record<string, string> = {
    event: 'Evento institucional',
    activity: 'Atividade pedagógica',
    exam: 'Avaliação',
    holiday: 'Feriado / Recesso',
}

export function AcademicCalendar({
    entries,
    emptyMessage = 'Nenhum compromisso programado no calendário.',
}: AcademicCalendarProps) {
    const { resolvedTheme } = useTheme()
    const isDark = resolvedTheme === 'dark'
    const [selectedEntry, setSelectedEntry] =
        useState<SchoolCalendarEntry | null>(null)

    const sxEvents = useMemo(() => toScheduleXEvents(entries), [entries])
    const entryMap = useMemo(() => {
        const map = new Map<string, SchoolCalendarEntry>()
        for (const item of entries) {
            map.set(String(item.id), item)
        }
        return map
    }, [entries])

    const initialDate = useMemo(() => {
        const first = sxEvents[0]?.start
        if (first && first instanceof Temporal.PlainDate) {
            return first
        }
        const now = new Date()
        return Temporal.PlainDate.from(now.toISOString().slice(0, 10))
    }, [sxEvents])

    const calendar = useNextCalendarApp({
        views: [
            createViewMonthGrid(),
            createViewWeek(),
            createViewDay(),
            createViewList(),
        ],
        defaultView: 'month-grid',
        locale: 'pt-BR',
        selectedDate: initialDate,
        isDark,
        events: sxEvents,
        calendars: {
            event: {
                colorName: 'event',
                lightColors: {
                    main: '#1e3a6d',
                    container: '#e8effa',
                    onContainer: '#102447',
                },
                darkColors: {
                    main: '#7da5e8',
                    container: '#1f3357',
                    onContainer: '#e4eeff',
                },
            },
            activity: {
                colorName: 'activity',
                lightColors: {
                    main: '#1f6f54',
                    container: '#e4f4ee',
                    onContainer: '#114231',
                },
                darkColors: {
                    main: '#66c2a2',
                    container: '#1a4235',
                    onContainer: '#dcf5ec',
                },
            },
            exam: {
                colorName: 'exam',
                lightColors: {
                    main: '#a36518',
                    container: '#fbf1e1',
                    onContainer: '#5c3608',
                },
                darkColors: {
                    main: '#e0a958',
                    container: '#4a3314',
                    onContainer: '#fdf0d8',
                },
            },
            holiday: {
                colorName: 'holiday',
                lightColors: {
                    main: '#9b2c2c',
                    container: '#fde8e8',
                    onContainer: '#63171b',
                },
                darkColors: {
                    main: '#f56565',
                    container: '#4a1c1c',
                    onContainer: '#fed7d7',
                },
            },
        },
        callbacks: {
            onEventClick(calendarEvent) {
                const found = entryMap.get(String(calendarEvent.id)) ?? null
                setSelectedEntry(found)
            },
        },
    })

    useEffect(() => {
        if (calendar) {
            calendar.setTheme(isDark ? 'dark' : 'light')
        }
    }, [calendar, isDark])

    useEffect(() => {
        if (calendar?.events) {
            calendar.events.set(sxEvents)
        }
    }, [calendar, sxEvents])

    if (entries.length === 0) {
        return (
            <Card variant="institutional">
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                    {emptyMessage}
                </CardContent>
            </Card>
        )
    }

    return (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
            <div className="sx-react-calendar-wrapper overflow-hidden rounded-lg border border-border bg-card">
                <ScheduleXCalendar calendarApp={calendar} />
            </div>

            <Card variant="institutional" className="h-fit">
                <CardHeader>
                    <CardTitle className="text-base">
                        Detalhes do Compromisso
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {selectedEntry ? (
                        <>
                            <div className="space-y-1.5">
                                <Badge
                                    variant={
                                        selectedEntry.category === 'activity'
                                            ? 'approved'
                                            : selectedEntry.category === 'exam'
                                              ? 'recovery'
                                              : 'institutional'
                                    }
                                >
                                    {categoryLabels[
                                        selectedEntry.category ?? 'event'
                                    ] ?? 'Evento'}
                                </Badge>
                                <h3 className="font-serif text-lg font-semibold leading-snug text-foreground">
                                    {selectedEntry.title}
                                </h3>
                            </div>

                            <div className="space-y-2 text-xs text-muted-foreground">
                                <div className="flex items-center gap-2">
                                    <CalendarIcon className="size-3.5 shrink-0 text-primary" />
                                    <span className="tabular-nums">
                                        {selectedEntry.startDate}
                                        {selectedEntry.endDate &&
                                        selectedEntry.endDate !==
                                            selectedEntry.startDate
                                            ? ` até ${selectedEntry.endDate}`
                                            : ''}
                                    </span>
                                </div>
                                {selectedEntry.time && (
                                    <div className="flex items-center gap-2">
                                        <Clock className="size-3.5 shrink-0 text-primary" />
                                        <span className="tabular-nums">
                                            {selectedEntry.time}
                                        </span>
                                    </div>
                                )}
                                {selectedEntry.location && (
                                    <div className="flex items-center gap-2">
                                        <MapPin className="size-3.5 shrink-0 text-primary" />
                                        <span>{selectedEntry.location}</span>
                                    </div>
                                )}
                            </div>

                            {selectedEntry.description && (
                                <p className="border-t pt-3 text-sm leading-relaxed text-foreground/90">
                                    {selectedEntry.description}
                                </p>
                            )}
                        </>
                    ) : (
                        <div className="space-y-3 py-2 text-sm text-muted-foreground">
                            <p>
                                Clique em qualquer compromisso no calendário ao
                                lado para consultar local, datas e orientações.
                            </p>
                            <div className="space-y-1.5 border-t pt-3 text-xs">
                                <p className="font-semibold uppercase tracking-wider text-foreground/80">
                                    Legenda
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                    <Badge variant="institutional">
                                        Eventos
                                    </Badge>
                                    <Badge variant="approved">Atividades</Badge>
                                    <Badge variant="recovery">Avaliações</Badge>
                                </div>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
