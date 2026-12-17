'use client'

import type * as React from 'react'

import { cn } from '@/lib/utils'

interface TableProps extends React.ComponentProps<'table'> {
    density?: 'comfortable' | 'compact'
    bordered?: boolean
}

function Table({
    className,
    density = 'comfortable',
    bordered = false,
    ...props
}: TableProps) {
    return (
        <div
            data-slot="table-container"
            className={cn(
                'relative w-full overflow-x-auto',
                bordered && 'rounded-lg border bg-card',
            )}
        >
            <table
                data-slot="table"
                data-density={density}
                className={cn(
                    'w-full caption-bottom text-sm tabular-nums',
                    density === 'compact' &&
                        '[&_th]:h-8 [&_th]:px-2.5 [&_td]:py-1.5 [&_td]:px-2.5 [&_td]:text-xs',
                    className,
                )}
                {...props}
            />
        </div>
    )
}

function TableHeader({ className, ...props }: React.ComponentProps<'thead'>) {
    return (
        <thead
            data-slot="table-header"
            className={cn('bg-muted/45 [&_tr]:border-b', className)}
            {...props}
        />
    )
}

function TableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
    return (
        <tbody
            data-slot="table-body"
            className={cn('[&_tr:last-child]:border-0', className)}
            {...props}
        />
    )
}

function TableFooter({ className, ...props }: React.ComponentProps<'tfoot'>) {
    return (
        <tfoot
            data-slot="table-footer"
            className={cn(
                'bg-muted/40 border-t font-medium [&>tr]:last:border-b-0',
                className,
            )}
            {...props}
        />
    )
}

function TableRow({ className, ...props }: React.ComponentProps<'tr'>) {
    return (
        <tr
            data-slot="table-row"
            className={cn(
                'hover:bg-muted/40 data-[state=selected]:bg-primary/5 border-b transition-colors',
                className,
            )}
            {...props}
        />
    )
}

interface TableHeadProps extends React.ComponentProps<'th'> {
    numeric?: boolean
}

function TableHead({ className, numeric, ...props }: TableHeadProps) {
    return (
        <th
            data-slot="table-head"
            className={cn(
                'text-muted-foreground h-9 px-3 text-left align-middle text-xs font-semibold uppercase tracking-wider whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]',
                numeric && 'text-right',
                className,
            )}
            {...props}
        />
    )
}

interface TableCellProps extends React.ComponentProps<'td'> {
    numeric?: boolean
}

function TableCell({ className, numeric, ...props }: TableCellProps) {
    return (
        <td
            data-slot="table-cell"
            className={cn(
                'px-3 py-2.5 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]',
                numeric && 'text-right tabular-nums',
                className,
            )}
            {...props}
        />
    )
}

function TableCaption({
    className,
    ...props
}: React.ComponentProps<'caption'>) {
    return (
        <caption
            data-slot="table-caption"
            className={cn('text-muted-foreground mt-4 text-xs', className)}
            {...props}
        />
    )
}

export {
    Table,
    TableBody,
    TableCaption,
    TableCell,
    TableFooter,
    TableHead,
    TableHeader,
    TableRow,
}
