'use client'

import { ptBR } from 'date-fns/locale'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import type * as React from 'react'
import { DayPicker } from 'react-day-picker'

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

function CalendarChevron({ orientation }: { orientation?: string }) {
    return orientation === 'left' ? (
        <ChevronLeftIcon className="size-4" />
    ) : (
        <ChevronRightIcon className="size-4" />
    )
}

function Calendar({
    className,
    classNames,
    showOutsideDays = true,
    ...props
}: React.ComponentProps<typeof DayPicker>) {
    return (
        <DayPicker
            locale={ptBR}
            showOutsideDays={showOutsideDays}
            className={cn('p-3', className)}
            classNames={{
                months: 'flex flex-col sm:flex-row gap-3',
                month: 'flex flex-col gap-3',
                month_caption:
                    'flex justify-center pt-1 relative items-center w-full',
                caption_label: 'text-sm font-semibold capitalize',
                nav: 'flex items-center gap-1',
                button_previous: cn(
                    buttonVariants({ variant: 'outline' }),
                    'size-7 bg-transparent p-0 opacity-70 hover:opacity-100 absolute left-1',
                ),
                button_next: cn(
                    buttonVariants({ variant: 'outline' }),
                    'size-7 bg-transparent p-0 opacity-70 hover:opacity-100 absolute right-1',
                ),
                month_grid: 'w-full border-collapse space-x-1',
                weekdays: 'flex',
                weekday:
                    'text-muted-foreground rounded-md w-8 font-medium text-[0.75rem] uppercase',
                week: 'flex w-full mt-1.5',
                day: 'relative p-0 text-center text-sm focus-within:relative focus-within:z-20 [&:has([aria-selected])]:bg-accent [&:has([aria-selected])]:rounded-md',
                day_button: cn(
                    buttonVariants({ variant: 'ghost' }),
                    'size-8 p-0 font-normal aria-selected:opacity-100 tabular-nums',
                ),
                selected:
                    'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground rounded-md',
                today: 'bg-accent text-accent-foreground font-semibold rounded-md',
                outside: 'text-muted-foreground opacity-50',
                disabled: 'text-muted-foreground opacity-40',
                hidden: 'invisible',
                ...classNames,
            }}
            components={{
                Chevron: CalendarChevron,
            }}
            {...props}
        />
    )
}

export { Calendar }
