'use client'

import { BookMarked, CheckCircle2, Plus, RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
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
import { Textarea } from '@/components/ui/textarea'
import { ROUTES } from '@/config'
import { useStudents } from '@/hooks/useStudents'
import { useUser } from '@/hooks/useUser'
import { formatDateBr } from '@/lib/formatters'
import api from '@/services/api'
import type { BookProps } from '@/types/book'
import type { ResourceLoanProps, ResourceProps } from '@/types/resources'
import { UserRole } from '@/types/user'

function getTodayIso(): string {
    return new Date().toISOString().split('T')[0]
}

export function ResourceLoansPanel({
    resources,
    onMutated,
}: {
    resources: ResourceProps[]
    onMutated?: () => void
}) {
    const { data: userInfo } = useUser()
    const isStaff =
        userInfo?.role === UserRole.STAFF ||
        userInfo?.role === UserRole.SUPERUSER
    const { data: students } = useStudents(isStaff)

    const [loans, setLoans] = useState<ResourceLoanProps[]>([])
    const [loading, setLoading] = useState(true)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [resourceId, setResourceId] = useState('')
    const [studentId, setStudentId] = useState('')
    const [loanDate, setLoanDate] = useState(getTodayIso())
    const [returnDate, setReturnDate] = useState(getTodayIso())
    const [saving, setSaving] = useState(false)

    const fetchLoans = useCallback(async () => {
        setLoading(true)
        try {
            const res = await api.get<ResourceLoanProps[]>(
                ROUTES.RESOURCE_LOANS,
            )
            setLoans(Array.isArray(res.data) ? res.data : [])
        } catch {
            setLoans([])
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        void fetchLoans()
    }, [fetchLoans])

    const handleCreateLoan = async () => {
        if (!resourceId || !studentId || !returnDate) {
            toast.error('Selecione o recurso, o estudante e a data prevista.')
            return
        }
        setSaving(true)
        try {
            await api.post(ROUTES.RESOURCE_LOANS, {
                resource: Number(resourceId),
                student: Number(studentId),
                loan_date: loanDate,
                return_date: returnDate,
            })
            toast.success('Empréstimo registrado com sucesso.')
            setDialogOpen(false)
            void fetchLoans()
            onMutated?.()
        } catch {
            toast.error('Não foi possível registrar o empréstimo.')
        } finally {
            setSaving(false)
        }
    }

    const handleMarkReturned = async (loan: ResourceLoanProps) => {
        try {
            await api.patch(`${ROUTES.RESOURCE_LOANS}${loan.id}/`, {
                actual_return_date: getTodayIso(),
            })
            toast.success('Devolução registrada.')
            void fetchLoans()
            onMutated?.()
        } catch {
            toast.error('Não foi possível registrar a devolução.')
        }
    }

    const today = getTodayIso()
    const resourceMap = new Map(resources.map((r) => [r.id, r.name]))
    const studentMap = new Map(students.map((s) => [s.id, s.full_name]))

    return (
        <Card variant="institutional">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <CardTitle className="text-base">
                        Empréstimos de Recursos
                    </CardTitle>
                    <CardDescription>
                        Controle de retiradas, devoluções e itens em atraso
                    </CardDescription>
                </div>
                {isStaff && (
                    <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                            setResourceId(
                                resources[0] ? String(resources[0].id) : '',
                            )
                            setStudentId(
                                students[0] ? String(students[0].id) : '',
                            )
                            setLoanDate(getTodayIso())
                            setReturnDate(getTodayIso())
                            setDialogOpen(true)
                        }}
                    >
                        <Plus className="size-4" />
                        <span>Novo Empréstimo</span>
                    </Button>
                )}
            </CardHeader>
            <CardContent className="overflow-x-auto">
                {loading ? (
                    <p className="py-6 text-sm text-muted-foreground">
                        Carregando empréstimos...
                    </p>
                ) : loans.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                        Nenhum empréstimo registrado.
                    </p>
                ) : (
                    <Table bordered>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Recurso</TableHead>
                                <TableHead>Estudante</TableHead>
                                <TableHead>Retirada</TableHead>
                                <TableHead>Prev. Devolução</TableHead>
                                <TableHead>Situação</TableHead>
                                {isStaff && (
                                    <TableHead className="text-right">
                                        Ações
                                    </TableHead>
                                )}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loans.map((loan) => {
                                const returned = Boolean(
                                    loan.actual_return_date,
                                )
                                const overdue =
                                    !returned && loan.return_date < today
                                return (
                                    <TableRow key={loan.id}>
                                        <TableCell className="font-medium">
                                            {loan.resource_details?.name ??
                                                resourceMap.get(
                                                    loan.resource,
                                                ) ??
                                                `Recurso #${loan.resource}`}
                                        </TableCell>
                                        <TableCell>
                                            {loan.student_details?.full_name ??
                                                studentMap.get(loan.student) ??
                                                `Aluno #${loan.student}`}
                                        </TableCell>
                                        <TableCell className="tabular-nums text-muted-foreground">
                                            {formatDateBr(loan.loan_date)}
                                        </TableCell>
                                        <TableCell className="tabular-nums text-muted-foreground">
                                            {formatDateBr(loan.return_date)}
                                        </TableCell>
                                        <TableCell>
                                            <span
                                                className={
                                                    returned
                                                        ? 'font-medium text-status-approved'
                                                        : overdue
                                                          ? 'font-medium text-status-failed'
                                                          : 'font-medium text-status-info'
                                                }
                                            >
                                                {returned
                                                    ? `Devolvido (${formatDateBr(loan.actual_return_date)})`
                                                    : overdue
                                                      ? 'Em atraso'
                                                      : 'Em aberto'}
                                            </span>
                                        </TableCell>
                                        {isStaff && (
                                            <TableCell className="text-right">
                                                {!returned ? (
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="xs"
                                                        onClick={() =>
                                                            void handleMarkReturned(
                                                                loan,
                                                            )
                                                        }
                                                    >
                                                        <RotateCcw className="size-3.5" />
                                                        <span>Devolver</span>
                                                    </Button>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                                        <CheckCircle2 className="size-3.5 text-status-approved" />
                                                        Concluído
                                                    </span>
                                                )}
                                            </TableCell>
                                        )}
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                    </Table>
                )}
            </CardContent>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Registrar Empréstimo</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="space-y-1.5">
                            <Label>Recurso</Label>
                            <Select
                                value={resourceId}
                                onValueChange={setResourceId}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecione" />
                                </SelectTrigger>
                                <SelectContent>
                                    {resources.map((r) => (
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
                        <div className="space-y-1.5">
                            <Label>Estudante</Label>
                            <Select
                                value={studentId}
                                onValueChange={setStudentId}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecione" />
                                </SelectTrigger>
                                <SelectContent>
                                    {students.map((s) => (
                                        <SelectItem
                                            key={s.id}
                                            value={String(s.id)}
                                        >
                                            {s.full_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label>Retirada</Label>
                                <Input
                                    type="date"
                                    value={loanDate}
                                    onChange={(e) =>
                                        setLoanDate(e.target.value)
                                    }
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Previsão de Devolução</Label>
                                <Input
                                    type="date"
                                    value={returnDate}
                                    onChange={(e) =>
                                        setReturnDate(e.target.value)
                                    }
                                />
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDialogOpen(false)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleCreateLoan()}
                        >
                            {saving ? 'Salvando...' : 'Confirmar empréstimo'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </Card>
    )
}

export function LibraryBooksPanel() {
    const { data: userInfo } = useUser()
    const isStaff =
        userInfo?.role === UserRole.STAFF ||
        userInfo?.role === UserRole.SUPERUSER
    const { data: students } = useStudents(isStaff)

    const [books, setBooks] = useState<BookProps[]>([])
    const [loading, setLoading] = useState(true)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [name, setName] = useState('')
    const [author, setAuthor] = useState('')
    const [summary, setSummary] = useState('')
    const [saving, setSaving] = useState(false)

    const fetchBooks = useCallback(async () => {
        setLoading(true)
        try {
            const res = await api.get<BookProps[]>(ROUTES.BOOKS)
            setBooks(Array.isArray(res.data) ? res.data : [])
        } catch {
            setBooks([])
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        void fetchBooks()
    }, [fetchBooks])

    const handleCreateBook = async () => {
        if (!name.trim() || !author.trim() || !summary.trim()) {
            toast.error('Preencha título, autor e resumo do livro.')
            return
        }
        setSaving(true)
        try {
            await api.post(ROUTES.BOOKS, {
                name: name.trim(),
                author: author.trim(),
                summary: summary.trim(),
            })
            toast.success('Livro adicionado ao acervo.')
            setDialogOpen(false)
            setName('')
            setAuthor('')
            setSummary('')
            void fetchBooks()
        } catch {
            toast.error('Não foi possível cadastrar o livro.')
        } finally {
            setSaving(false)
        }
    }

    const handleAssignTenant = async (
        bookId: number,
        tenantId: number | null,
    ) => {
        try {
            await api.patch(`${ROUTES.BOOKS}${bookId}/`, { tenant: tenantId })
            toast.success(
                tenantId
                    ? 'Empréstimo do livro registrado.'
                    : 'Livro devolvido ao acervo.',
            )
            void fetchBooks()
        } catch {
            toast.error('Não foi possível atualizar a situação do livro.')
        }
    }

    return (
        <Card variant="institutional">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <BookMarked className="size-4" strokeWidth={1.75} />
                        <span>Acervo de Livros</span>
                    </CardTitle>
                    <CardDescription>
                        Controle de biblioteca e empréstimos de exemplares a
                        estudantes
                    </CardDescription>
                </div>
                {isStaff && (
                    <Button
                        type="button"
                        size="sm"
                        onClick={() => setDialogOpen(true)}
                    >
                        <Plus className="size-4" />
                        <span>Novo Livro</span>
                    </Button>
                )}
            </CardHeader>
            <CardContent className="overflow-x-auto">
                {loading ? (
                    <p className="py-6 text-sm text-muted-foreground">
                        Carregando acervo...
                    </p>
                ) : books.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                        Nenhum livro cadastrado no acervo.
                    </p>
                ) : (
                    <Table bordered>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Título</TableHead>
                                <TableHead>Autor</TableHead>
                                <TableHead>Situação</TableHead>
                                {isStaff && (
                                    <TableHead className="w-56 text-right">
                                        Empréstimo
                                    </TableHead>
                                )}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {books.map((book) => (
                                <TableRow key={book.id}>
                                    <TableCell className="whitespace-normal">
                                        <p className="font-medium text-foreground">
                                            {book.name}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {book.summary}
                                        </p>
                                    </TableCell>
                                    <TableCell>{book.author}</TableCell>
                                    <TableCell>
                                        <span
                                            className={
                                                book.tenant
                                                    ? 'font-medium text-status-info'
                                                    : 'font-medium text-status-approved'
                                            }
                                        >
                                            {book.tenant
                                                ? `Emprestado · ${book.tenant_details?.full_name ?? `Aluno #${book.tenant}`}`
                                                : 'Disponível'}
                                        </span>
                                    </TableCell>
                                    {isStaff && (
                                        <TableCell className="text-right">
                                            {book.tenant ? (
                                                <Button
                                                    type="button"
                                                    size="xs"
                                                    variant="outline"
                                                    onClick={() =>
                                                        void handleAssignTenant(
                                                            book.id,
                                                            null,
                                                        )
                                                    }
                                                >
                                                    <RotateCcw className="size-3.5" />
                                                    <span>Devolver</span>
                                                </Button>
                                            ) : (
                                                <Select
                                                    onValueChange={(v) =>
                                                        void handleAssignTenant(
                                                            book.id,
                                                            Number(v),
                                                        )
                                                    }
                                                >
                                                    <SelectTrigger className="ml-auto h-8 w-44 text-xs">
                                                        <SelectValue placeholder="Emprestar para..." />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {students.map((s) => (
                                                            <SelectItem
                                                                key={s.id}
                                                                value={String(
                                                                    s.id,
                                                                )}
                                                            >
                                                                {s.full_name}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            )}
                                        </TableCell>
                                    )}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Cadastrar Livro no Acervo</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="space-y-1.5">
                            <Label>Título</Label>
                            <Input
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Autor</Label>
                            <Input
                                value={author}
                                onChange={(e) => setAuthor(e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Resumo</Label>
                            <Textarea
                                rows={3}
                                maxLength={200}
                                value={summary}
                                onChange={(e) => setSummary(e.target.value)}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDialogOpen(false)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleCreateBook()}
                        >
                            {saving ? 'Salvando...' : 'Cadastrar'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </Card>
    )
}
