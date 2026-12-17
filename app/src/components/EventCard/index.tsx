import { Calendar, Clock, MapPin } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import type { EventProps } from '@/types/event'

interface EventCardProps {
    event: EventProps
    onClick?: (event: EventProps) => void
}

export function EventCard({ event, onClick }: EventCardProps) {
    return (
        <Card variant="institutional" className="w-full">
            <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <CardTitle className="font-serif text-lg">
                        {event.title}
                    </CardTitle>
                    {event.start_date && (
                        <Badge variant="institutional" className="tabular-nums">
                            {event.start_date}
                            {event.end_date ? ` — ${event.end_date}` : ''}
                        </Badge>
                    )}
                </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
                <div className="space-y-1.5 text-xs text-muted-foreground">
                    {event.start_date && (
                        <div className="flex items-center gap-2 tabular-nums">
                            <Calendar
                                className="size-3.5 shrink-0 text-primary"
                                strokeWidth={1.75}
                            />
                            <span>
                                {event.start_date}
                                {event.end_date && ` - ${event.end_date}`}
                            </span>
                        </div>
                    )}

                    {(event.start_time || event.end_time) && (
                        <div className="flex items-center gap-2 tabular-nums">
                            <Clock
                                className="size-3.5 shrink-0 text-primary"
                                strokeWidth={1.75}
                            />
                            <span>
                                {event.start_time}
                                {event.end_time && ` - ${event.end_time}`}
                            </span>
                        </div>
                    )}

                    {event.location && (
                        <div className="flex items-center gap-2">
                            <MapPin
                                className="size-3.5 shrink-0 text-primary"
                                strokeWidth={1.75}
                            />
                            <span>{event.location}</span>
                        </div>
                    )}
                </div>

                {event.description && (
                    <p className="pt-1 text-sm leading-relaxed text-foreground/85">
                        {event.description}
                    </p>
                )}
            </CardContent>
            {onClick && (
                <CardFooter className="flex justify-end">
                    <Button
                        type="button"
                        size="sm"
                        onClick={() => onClick(event)}
                    >
                        Ver detalhes
                    </Button>
                </CardFooter>
            )}
        </Card>
    )
}
