import { cva, type VariantProps } from 'class-variance-authority'
import type * as React from 'react'

import { cn } from '@/lib/utils'

const cardVariants = cva(
    'bg-card text-card-foreground flex flex-col rounded-lg border transition-colors',
    {
        variants: {
            variant: {
                default: 'gap-5 py-5 shadow-2xs',
                institutional:
                    'gap-0 overflow-hidden shadow-2xs [&>[data-slot=card-header]]:border-b [&>[data-slot=card-header]]:bg-muted/35 [&>[data-slot=card-header]]:py-4 [&>[data-slot=card-content]]:py-5 [&>[data-slot=card-footer]]:border-t [&>[data-slot=card-footer]]:bg-muted/20 [&>[data-slot=card-footer]]:py-3.5',
                kpi: 'gap-2.5 py-4 shadow-2xs border-border/90',
                document:
                    'gap-0 overflow-hidden border-border shadow-sm bg-card print:border-0 print:shadow-none',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    },
)

function Card({
    className,
    variant,
    ...props
}: React.ComponentProps<'div'> & VariantProps<typeof cardVariants>) {
    return (
        <div
            data-slot="card"
            data-variant={variant ?? 'default'}
            className={cn(cardVariants({ variant }), className)}
            {...props}
        />
    )
}

function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
    return (
        <div
            data-slot="card-header"
            className={cn(
                '@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1 px-5 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-4',
                className,
            )}
            {...props}
        />
    )
}

function CardTitle({ className, ...props }: React.ComponentProps<'div'>) {
    return (
        <div
            data-slot="card-title"
            className={cn(
                'leading-snug font-semibold tracking-tight text-foreground',
                className,
            )}
            {...props}
        />
    )
}

function CardDescription({ className, ...props }: React.ComponentProps<'div'>) {
    return (
        <div
            data-slot="card-description"
            className={cn('text-muted-foreground text-sm', className)}
            {...props}
        />
    )
}

function CardAction({ className, ...props }: React.ComponentProps<'div'>) {
    return (
        <div
            data-slot="card-action"
            className={cn(
                'col-start-2 row-span-2 row-start-1 self-start justify-self-end',
                className,
            )}
            {...props}
        />
    )
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
    return (
        <div
            data-slot="card-content"
            className={cn('px-5', className)}
            {...props}
        />
    )
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
    return (
        <div
            data-slot="card-footer"
            className={cn('flex items-center px-5 [.border-t]:pt-4', className)}
            {...props}
        />
    )
}

export {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    cardVariants,
}
