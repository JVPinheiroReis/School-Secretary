'use client'

import { ChevronLeft, ChevronRight, Search, Shield } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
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
import { ROUTES } from '@/config'
import { useUser } from '@/hooks/useUser'
import api from '@/services/api'
import { UserRole } from '@/types/user'

interface AuditLogEntry {
    id: number
    actor_name: string
    actor_email?: string | null
    action: 'CREATE' | 'UPDATE' | 'DELETE'
    model_name: string
    object_id: string
    summary: string
    created_at: string
}

interface PaginatedAuditResponse {
    count: number
    next: string | null
    previous: string | null
    results: AuditLogEntry[]
}

const ACTION_META: Record<string, { label: string; className: string }> = {
    CREATE: { label: 'Criação', className: 'text-status-approved' },
    UPDATE: { label: 'Alteração', className: 'text-status-info' },
    DELETE: { label: 'Exclusão', className: 'text-status-failed' },
}

const MODEL_LABELS: Record<string, string> = {
    Grade: 'Nota',
    Contract: 'Contrato',
    Tuition: 'Mensalidade',
    Warning: 'Advertência',
    Suspension: 'Suspensão',
    Enrollment: 'Matrícula',
}

export default function AuditPage() {
    const { data: userInfo, loading: loadingUser } = useUser()
    const isAdmin =
        userInfo?.role === UserRole.STAFF ||
        userInfo?.role === UserRole.SUPERUSER

    const [logs, setLogs] = useState<AuditLogEntry[]>([])
    const [count, setCount] = useState(0)
    const [page, setPage] = useState(1)
    const [hasNext, setHasNext] = useState(false)
    const [hasPrev, setHasPrev] = useState(false)
    const [search, setSearch] = useState('')
    const [actionFilter, setActionFilter] = useState('ALL')
    const [modelFilter, setModelFilter] = useState('ALL')
    const [loading, setLoading] = useState(true)

    const loadLogs = useCallback(async () => {
        if (!isAdmin) {
            setLoading(false)
            return
        }
        setLoading(true)
        try {
            const params = new URLSearchParams({
                page: String(page),
                page_size: '20',
            })
            if (search.trim()) params.set('search', search.trim())
            if (actionFilter !== 'ALL') params.set('action', actionFilter)
            if (modelFilter !== 'ALL') params.set('model_name', modelFilter)

            const res = await api.get<PaginatedAuditResponse>(
                `${ROUTES.AUDIT_LOGS}?${params.toString()}`,
            )
            setLogs(res.data.results ?? [])
            setCount(res.data.count ?? 0)
            setHasNext(Boolean(res.data.next))
            setHasPrev(Boolean(res.data.previous))
        } catch {
            setLogs([])
            setCount(0)
        } finally {
            setLoading(false)
        }
    }, [isAdmin, page, search, actionFilter, modelFilter])

    useEffect(() => {
        if (!loadingUser) {
            void loadLogs()
        }
    }, [loadingUser, loadLogs])

    if (loadingUser) return <FullScreenLoading />

    if (!isAdmin) {
        return (
            <div className="min-w-0 space-y-6">
                <PageHeader
                    title="Trilha de Auditoria"
                    description="Acesso restrito à secretaria e direção."
                />
                <Card variant="institutional">
                    <CardContent className="py-8 text-sm text-muted-foreground">
                        Você não possui permissão para consultar os logs de
                        auditoria.
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
        <div className="min-w-0 space-y-6">
            <PageHeader
                title="Trilha de Auditoria"
                description="Registro persistente de criação, alteração e exclusão em notas, contratos, mensalidades, ocorrências e matrículas."
            />

            <Card variant="institutional">
                <CardHeader className="gap-4 border-b border-border/70 pb-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Shield className="size-4" strokeWidth={1.75} />
                                <span>Eventos Registrados ({count})</span>
                            </CardTitle>
                            <CardDescription>
                                Filtre por ação, entidade ou palavra-chave
                            </CardDescription>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative w-full sm:w-56">
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(e) => {
                                        setPage(1)
                                        setSearch(e.target.value)
                                    }}
                                    placeholder="Buscar ator ou resumo..."
                                    className="h-9 pl-8"
                                />
                            </div>
                            <Select
                                value={actionFilter}
                                onValueChange={(v) => {
                                    setPage(1)
                                    setActionFilter(v)
                                }}
                            >
                                <SelectTrigger className="w-36">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">
                                        Todas ações
                                    </SelectItem>
                                    <SelectItem value="CREATE">
                                        Criação
                                    </SelectItem>
                                    <SelectItem value="UPDATE">
                                        Alteração
                                    </SelectItem>
                                    <SelectItem value="DELETE">
                                        Exclusão
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            <Select
                                value={modelFilter}
                                onValueChange={(v) => {
                                    setPage(1)
                                    setModelFilter(v)
                                }}
                            >
                                <SelectTrigger className="w-40">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">
                                        Todos módulos
                                    </SelectItem>
                                    {Object.entries(MODEL_LABELS).map(
                                        ([key, lbl]) => (
                                            <SelectItem key={key} value={key}>
                                                {lbl}
                                            </SelectItem>
                                        ),
                                    )}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="overflow-x-auto pt-4">
                    {loading ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            Carregando trilha de auditoria...
                        </p>
                    ) : logs.length === 0 ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            Nenhum evento de auditoria encontrado.
                        </p>
                    ) : (
                        <>
                            <Table bordered>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-40">
                                            Data / Hora
                                        </TableHead>
                                        <TableHead className="w-28">
                                            Ação
                                        </TableHead>
                                        <TableHead className="w-32">
                                            Módulo
                                        </TableHead>
                                        <TableHead className="w-44">
                                            Responsável
                                        </TableHead>
                                        <TableHead>Resumo</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {logs.map((entry) => {
                                        const meta =
                                            ACTION_META[entry.action] ??
                                            ACTION_META.UPDATE
                                        return (
                                            <TableRow key={entry.id}>
                                                <TableCell className="tabular-nums text-xs text-muted-foreground">
                                                    {new Date(
                                                        entry.created_at,
                                                    ).toLocaleString('pt-BR')}
                                                </TableCell>
                                                <TableCell>
                                                    <span
                                                        className={`font-medium ${meta.className}`}
                                                    >
                                                        {meta.label}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="font-medium">
                                                    {MODEL_LABELS[
                                                        entry.model_name
                                                    ] ?? entry.model_name}{' '}
                                                    <span className="font-mono text-xs text-muted-foreground">
                                                        #{entry.object_id}
                                                    </span>
                                                </TableCell>
                                                <TableCell>
                                                    {entry.actor_name}
                                                </TableCell>
                                                <TableCell className="whitespace-normal text-muted-foreground">
                                                    {entry.summary}
                                                </TableCell>
                                            </TableRow>
                                        )
                                    })}
                                </TableBody>
                            </Table>

                            <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                                <span className="tabular-nums">
                                    Página {page} · {count} registros no total
                                </span>
                                <div className="flex items-center gap-1.5">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="xs"
                                        disabled={!hasPrev}
                                        onClick={() =>
                                            setPage((p) => Math.max(1, p - 1))
                                        }
                                    >
                                        <ChevronLeft className="size-3.5" />
                                        <span>Anterior</span>
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="xs"
                                        disabled={!hasNext}
                                        onClick={() => setPage((p) => p + 1)}
                                    >
                                        <span>Próxima</span>
                                        <ChevronRight className="size-3.5" />
                                    </Button>
                                </div>
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
