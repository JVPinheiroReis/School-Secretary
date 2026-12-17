'use client'

import {
    type ColumnDef,
    type ColumnFiltersState,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    type SortingState,
    useReactTable,
} from '@tanstack/react-table'
import {
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
    Download,
    Rows3,
    Rows4,
    Search,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import { cn } from '@/lib/utils'

export interface FacetFilterOption {
    label: string
    value: string
}

interface SchoolDataTableProps<TData, TValue> {
    columns: ColumnDef<TData, TValue>[]
    data: TData[]
    searchPlaceholder?: string
    emptyMessage?: string
    filterColumnId?: string
    filterLabel?: string
    filterOptions?: FacetFilterOption[]
    exportFilename?: string
    pageSize?: number
    initialDensity?: 'comfortable' | 'compact'
    className?: string
}

export function SortableColumnHeader({
    label,
    onClick,
    className,
}: {
    label: string
    onClick: () => void
    className?: string
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                'inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors cursor-pointer',
                className,
            )}
        >
            <span>{label}</span>
            <ArrowUpDown className="size-3.5 opacity-60" />
        </button>
    )
}

export function SchoolDataTable<TData, TValue>({
    columns,
    data,
    searchPlaceholder = 'Buscar registros...',
    emptyMessage = 'Nenhum registro encontrado.',
    filterColumnId,
    filterLabel = 'Filtrar',
    filterOptions,
    exportFilename,
    pageSize = 10,
    initialDensity = 'comfortable',
    className,
}: SchoolDataTableProps<TData, TValue>) {
    const [sorting, setSorting] = React.useState<SortingState>([])
    const [columnFilters, setColumnFilters] =
        React.useState<ColumnFiltersState>([])
    const [globalFilter, setGlobalFilter] = React.useState('')
    const [density, setDensity] = React.useState<'comfortable' | 'compact'>(
        initialDensity,
    )

    const table = useReactTable({
        data,
        columns,
        state: {
            sorting,
            columnFilters,
            globalFilter,
        },
        initialState: {
            pagination: {
                pageSize,
            },
        },
        onSortingChange: setSorting,
        onColumnFiltersChange: setColumnFilters,
        onGlobalFilterChange: setGlobalFilter,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    })

    const activeFacetValue = filterColumnId
        ? ((table.getColumn(filterColumnId)?.getFilterValue() as string) ??
          '__all__')
        : '__all__'

    const handleExportCsv = () => {
        if (!exportFilename) return
        const visibleColumns = table.getVisibleLeafColumns()
        const headers = visibleColumns.map((col) =>
            typeof col.columnDef.header === 'string'
                ? col.columnDef.header
                : col.id,
        )
        const rows = table.getFilteredRowModel().rows.map((row) =>
            visibleColumns.map((col) => {
                const raw = row.getValue(col.id)
                const text =
                    raw === null || raw === undefined ? '' : String(raw)
                return `"${text.replace(/"/g, '""')}"`
            }),
        )
        const csvContent = [
            headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(','),
            ...rows.map((r) => r.join(',')),
        ].join('\n')

        const blob = new Blob([`\uFEFF${csvContent}`], {
            type: 'text/csv;charset=utf-8;',
        })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = exportFilename.endsWith('.csv')
            ? exportFilename
            : `${exportFilename}.csv`
        link.click()
        URL.revokeObjectURL(url)
    }

    const totalFiltered = table.getFilteredRowModel().rows.length
    const pageIndex = table.getState().pagination.pageIndex
    const pageCount = Math.max(1, table.getPageCount())

    return (
        <div className={cn('space-y-3', className)}>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                    <div className="relative w-full sm:max-w-xs">
                        <Search
                            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                            strokeWidth={1.75}
                        />
                        <Input
                            value={globalFilter}
                            onChange={(e) => setGlobalFilter(e.target.value)}
                            placeholder={searchPlaceholder}
                            aria-label={searchPlaceholder}
                            className="h-9 bg-card pl-8"
                        />
                    </div>

                    {filterColumnId &&
                        filterOptions &&
                        filterOptions.length > 0 && (
                            <Select
                                value={activeFacetValue}
                                onValueChange={(value) => {
                                    table
                                        .getColumn(filterColumnId)
                                        ?.setFilterValue(
                                            value === '__all__'
                                                ? undefined
                                                : value,
                                        )
                                }}
                            >
                                <SelectTrigger
                                    aria-label={filterLabel}
                                    className="w-[180px]"
                                >
                                    <SelectValue placeholder={filterLabel} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="__all__">
                                        Todos ({filterLabel})
                                    </SelectItem>
                                    {filterOptions.map((opt) => (
                                        <SelectItem
                                            key={opt.value}
                                            value={opt.value}
                                        >
                                            {opt.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                            setDensity((prev) =>
                                prev === 'comfortable'
                                    ? 'compact'
                                    : 'comfortable',
                            )
                        }
                        title={
                            density === 'comfortable'
                                ? 'Alternar para modo compacto'
                                : 'Alternar para modo confortável'
                        }
                    >
                        {density === 'comfortable' ? (
                            <Rows4 className="size-3.5" strokeWidth={1.75} />
                        ) : (
                            <Rows3 className="size-3.5" strokeWidth={1.75} />
                        )}
                        <span className="hidden sm:inline">
                            {density === 'comfortable'
                                ? 'Compacto'
                                : 'Confortável'}
                        </span>
                    </Button>

                    {exportFilename && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleExportCsv}
                            disabled={totalFiltered === 0}
                        >
                            <Download className="size-3.5" strokeWidth={1.75} />
                            <span>CSV</span>
                        </Button>
                    )}
                </div>
            </div>

            <Table bordered density={density}>
                <TableHeader>
                    {table.getHeaderGroups().map((headerGroup) => (
                        <TableRow key={headerGroup.id}>
                            {headerGroup.headers.map((header) => (
                                <TableHead key={header.id}>
                                    {header.isPlaceholder
                                        ? null
                                        : flexRender(
                                              header.column.columnDef.header,
                                              header.getContext(),
                                          )}
                                </TableHead>
                            ))}
                        </TableRow>
                    ))}
                </TableHeader>
                <TableBody>
                    {table.getRowModel().rows.length > 0 ? (
                        table.getRowModel().rows.map((row) => (
                            <TableRow
                                key={row.id}
                                data-state={row.getIsSelected() && 'selected'}
                            >
                                {row.getVisibleCells().map((cell) => (
                                    <TableCell key={cell.id}>
                                        {flexRender(
                                            cell.column.columnDef.cell,
                                            cell.getContext(),
                                        )}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell
                                colSpan={columns.length}
                                className="h-24 text-center text-muted-foreground"
                            >
                                {emptyMessage}
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>

            <div className="flex flex-col gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <span className="tabular-nums">
                    {totalFiltered === 1
                        ? '1 registro encontrado'
                        : `${totalFiltered} registros encontrados`}
                </span>
                <div className="flex items-center gap-2">
                    <span className="tabular-nums">
                        Página {pageIndex + 1} de {pageCount}
                    </span>
                    <div className="flex items-center gap-1">
                        <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => table.previousPage()}
                            disabled={!table.getCanPreviousPage()}
                            aria-label="Página anterior"
                        >
                            <ChevronLeft className="size-3.5" />
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => table.nextPage()}
                            disabled={!table.getCanNextPage()}
                            aria-label="Próxima página"
                        >
                            <ChevronRight className="size-3.5" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    )
}
