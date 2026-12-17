'use client'

import { Pencil, Plus, Search, Trash2, Upload, UserCog } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { FullScreenError } from '@/components/FullScreenError'
import { FullScreenLoading } from '@/components/FullScreenLoading'
import { PageHeader } from '@/components/school/PageHeader'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { Switch } from '@/components/ui/switch'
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
import { useUsers } from '@/hooks/useUsers'
import { getRoleLabel } from '@/lib/school'
import api from '@/services/api'
import { type UserProps, UserRole } from '@/types/user'

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
    { value: UserRole.STUDENT, label: 'Estudante' },
    { value: UserRole.GUARDIAN, label: 'Responsável' },
    { value: UserRole.PROFESSOR, label: 'Professor(a)' },
    { value: UserRole.STAFF, label: 'Secretaria' },
    { value: UserRole.SUPERUSER, label: 'Direção' },
]

const userFormSchema = z.object({
    name: z.string().trim().min(2, 'Informe o nome completo.'),
    email: z.string().trim().email('Informe um e-mail válido.'),
    role: z.enum([
        UserRole.STUDENT,
        UserRole.GUARDIAN,
        UserRole.PROFESSOR,
        UserRole.STAFF,
        UserRole.SUPERUSER,
    ]),
    is_active: z.boolean(),
    password: z.string().optional(),
})

export default function UsersPage() {
    const { data: currentUser, loading: loadingCurrent } = useUser()
    const isAdmin =
        currentUser?.role === UserRole.STAFF ||
        currentUser?.role === UserRole.SUPERUSER

    const {
        data: users,
        loading: loadingUsers,
        error,
        refetch,
        createUser,
        updateUser,
        deleteUser,
    } = useUsers(isAdmin)

    const [search, setSearch] = useState('')
    const [roleFilter, setRoleFilter] = useState<string>('ALL')
    const [dialogOpen, setDialogOpen] = useState(false)
    const [importOpen, setImportOpen] = useState(false)
    const [csvFile, setCsvFile] = useState<File | null>(null)
    const [importing, setImporting] = useState(false)
    const [importResult, setImportResult] = useState<{
        created: number
        errors: { row: number; error: string }[]
    } | null>(null)
    const [editingUser, setEditingUser] = useState<UserProps | null>(null)
    const [deletingUser, setDeletingUser] = useState<UserProps | null>(null)

    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [role, setRole] = useState<UserRole>(UserRole.STUDENT)
    const [isActive, setIsActive] = useState(true)
    const [password, setPassword] = useState('')
    const [formError, setFormError] = useState<string | null>(null)
    const [saving, setSaving] = useState(false)

    const filteredUsers = useMemo(() => {
        const term = search.trim().toLowerCase()
        return users.filter((u) => {
            if (roleFilter !== 'ALL' && u.role !== roleFilter) return false
            if (!term) return true
            return (
                u.name.toLowerCase().includes(term) ||
                u.email.toLowerCase().includes(term)
            )
        })
    }, [users, search, roleFilter])

    const openCreateDialog = () => {
        setEditingUser(null)
        setName('')
        setEmail('')
        setRole(UserRole.STUDENT)
        setIsActive(true)
        setPassword('')
        setFormError(null)
        setDialogOpen(true)
    }

    const openEditDialog = (user: UserProps) => {
        setEditingUser(user)
        setName(user.name)
        setEmail(user.email)
        setRole(user.role)
        setIsActive(user.is_active !== false)
        setPassword('')
        setFormError(null)
        setDialogOpen(true)
    }

    const handleSave = async () => {
        setFormError(null)
        const parsed = userFormSchema.safeParse({
            name,
            email,
            role,
            is_active: isActive,
            password,
        })
        if (!parsed.success) {
            setFormError(parsed.error.issues[0]?.message ?? 'Dados inválidos.')
            return
        }
        if (!editingUser && (!password || password.length < 6)) {
            setFormError(
                'Informe uma senha inicial com pelo menos 6 caracteres.',
            )
            return
        }

        setSaving(true)
        try {
            if (editingUser) {
                await updateUser(editingUser.id, {
                    name: parsed.data.name,
                    email: parsed.data.email,
                    role: parsed.data.role,
                    is_active: parsed.data.is_active,
                    ...(password.trim() ? { password: password.trim() } : {}),
                })
                toast.success('Usuário atualizado com sucesso.')
            } else {
                await createUser({
                    name: parsed.data.name,
                    email: parsed.data.email,
                    role: parsed.data.role,
                    is_active: parsed.data.is_active,
                    password: password.trim(),
                })
                toast.success('Usuário cadastrado com sucesso.')
            }
            setDialogOpen(false)
        } catch {
            setFormError(
                'Não foi possível salvar o usuário. Verifique se o e-mail já está em uso.',
            )
        } finally {
            setSaving(false)
        }
    }

    const handleConfirmDelete = async () => {
        if (!deletingUser) return
        try {
            await deleteUser(deletingUser.id)
            toast.success('Usuário removido com sucesso.')
        } catch {
            toast.error('Não foi possível remover o usuário.')
        } finally {
            setDeletingUser(null)
        }
    }

    const handleDownloadCsvTemplate = () => {
        const content =
            'full_name,email,registration_number,cpf,phone_number,birthday,address,group_id,password\n' +
            'Exemplo Estudante,exemplo@colegioexemplo.edu.br,202699,52998224725,(11) 99999-0000,2010-05-10,01310100,1,dev123\n'
        const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = 'modelo-importacao-alunos.csv'
        link.click()
        URL.revokeObjectURL(url)
    }

    const handleImportCsv = async () => {
        if (!csvFile) {
            toast.error('Selecione um arquivo CSV.')
            return
        }
        setImporting(true)
        setImportResult(null)
        try {
            const fd = new FormData()
            fd.append('file', csvFile)
            const res = await api.post<{
                created: number
                errors: { row: number; error: string }[]
            }>(ROUTES.STUDENTS_IMPORT_CSV, fd, {
                headers: { 'Content-Type': 'multipart/form-data' },
            })
            setImportResult(res.data)
            toast.success(
                `${res.data.created} estudante(s) importado(s) com sucesso.`,
            )
            void refetch()
        } catch {
            toast.error('Não foi possível processar o arquivo CSV.')
        } finally {
            setImporting(false)
        }
    }

    if (loadingCurrent || (isAdmin && loadingUsers)) {
        return <FullScreenLoading />
    }

    if (!isAdmin) {
        return (
            <div className="min-w-0 space-y-6">
                <PageHeader
                    title="Gestão de Usuários"
                    description="Módulo restrito à secretaria e direção."
                />
                <Card variant="institutional">
                    <CardContent className="py-8 text-sm text-muted-foreground">
                        Você não possui permissão para gerenciar contas de
                        usuários.
                    </CardContent>
                </Card>
            </div>
        )
    }

    if (error) {
        return <FullScreenError error={error} />
    }

    return (
        <div className="min-w-0 space-y-6">
            <PageHeader
                title="Gestão de Usuários"
                description="Cadastro, alteração de papéis, ativação e controle de contas do portal."
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                setCsvFile(null)
                                setImportResult(null)
                                setImportOpen(true)
                            }}
                        >
                            <Upload className="size-4" strokeWidth={1.75} />
                            <span>Importar Alunos (CSV)</span>
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            onClick={openCreateDialog}
                        >
                            <Plus className="size-4" strokeWidth={1.75} />
                            <span>Novo Usuário</span>
                        </Button>
                    </div>
                }
            />

            <Card variant="institutional">
                <CardHeader className="gap-4 border-b border-border/70 pb-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <CardTitle className="text-base tabular-nums">
                            Contas cadastradas ({filteredUsers.length})
                        </CardTitle>
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative w-full sm:w-64">
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Buscar por nome ou e-mail..."
                                    className="h-9 pl-8"
                                />
                            </div>
                            <Select
                                value={roleFilter}
                                onValueChange={setRoleFilter}
                            >
                                <SelectTrigger className="w-40">
                                    <SelectValue placeholder="Papel" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">
                                        Todos os papéis
                                    </SelectItem>
                                    {ROLE_OPTIONS.map((opt) => (
                                        <SelectItem
                                            key={opt.value}
                                            value={opt.value}
                                        >
                                            {opt.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="overflow-x-auto pt-4">
                    {filteredUsers.length === 0 ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            Nenhum usuário encontrado com os filtros atuais.
                        </p>
                    ) : (
                        <Table bordered>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nome</TableHead>
                                    <TableHead>E-mail</TableHead>
                                    <TableHead className="w-36">
                                        Papel
                                    </TableHead>
                                    <TableHead className="w-28">
                                        Situação
                                    </TableHead>
                                    <TableHead className="w-24 text-center">
                                        2FA
                                    </TableHead>
                                    <TableHead className="w-36 text-right">
                                        Ações
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredUsers.map((user) => (
                                    <TableRow key={user.id}>
                                        <TableCell className="font-medium text-foreground">
                                            {user.name}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {user.email}
                                        </TableCell>
                                        <TableCell>
                                            {getRoleLabel(user.role)}
                                        </TableCell>
                                        <TableCell>
                                            <span
                                                className={
                                                    user.is_active !== false
                                                        ? 'font-medium text-status-approved'
                                                        : 'font-medium text-status-failed'
                                                }
                                            >
                                                {user.is_active !== false
                                                    ? 'Ativo'
                                                    : 'Inativo'}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-center text-xs">
                                            <span
                                                className={
                                                    user.two_factor_enabled
                                                        ? 'font-medium text-status-approved'
                                                        : 'text-muted-foreground'
                                                }
                                            >
                                                {user.two_factor_enabled
                                                    ? 'Ativo'
                                                    : '—'}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="inline-flex items-center justify-end gap-1.5">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="xs"
                                                    onClick={() =>
                                                        openEditDialog(user)
                                                    }
                                                >
                                                    <Pencil className="size-3.5" />
                                                    <span>Editar</span>
                                                </Button>
                                                {currentUser?.id !==
                                                    user.id && (
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="xs"
                                                        aria-label={`Remover ${user.name}`}
                                                        onClick={() =>
                                                            setDeletingUser(
                                                                user,
                                                            )
                                                        }
                                                        className="text-muted-foreground hover:text-destructive"
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <UserCog className="size-4" strokeWidth={1.75} />
                            <span>
                                {editingUser
                                    ? 'Editar Usuário'
                                    : 'Novo Usuário'}
                            </span>
                        </DialogTitle>
                        <DialogDescription>
                            Defina os dados de acesso e o papel institucional da
                            conta.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="user-name">Nome Completo</Label>
                            <Input
                                id="user-name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="user-email">E-mail</Label>
                            <Input
                                id="user-email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="user-role">Papel</Label>
                            <Select
                                value={role}
                                onValueChange={(v) => setRole(v as UserRole)}
                            >
                                <SelectTrigger id="user-role">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {ROLE_OPTIONS.map((opt) => (
                                        <SelectItem
                                            key={opt.value}
                                            value={opt.value}
                                        >
                                            {opt.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="user-password">
                                {editingUser
                                    ? 'Nova Senha (opcional)'
                                    : 'Senha Inicial'}
                            </Label>
                            <Input
                                id="user-password"
                                type="password"
                                placeholder={
                                    editingUser
                                        ? 'Deixe em branco para manter'
                                        : 'Mínimo 6 caracteres'
                                }
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center justify-between rounded-md border border-border/70 px-3 py-2">
                            <Label htmlFor="user-active" className="text-sm">
                                Conta ativa
                            </Label>
                            <Switch
                                id="user-active"
                                checked={isActive}
                                onCheckedChange={setIsActive}
                            />
                        </div>
                        {formError && (
                            <p className="text-xs text-destructive">
                                {formError}
                            </p>
                        )}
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
                            onClick={() => void handleSave()}
                            disabled={saving}
                        >
                            {saving ? 'Salvando...' : 'Salvar'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={importOpen} onOpenChange={setImportOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            Importar Alunos em Massa (CSV)
                        </DialogTitle>
                        <DialogDescription>
                            Envie uma planilha CSV UTF-8 com os dados dos
                            estudantes para cadastro em lote.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={handleDownloadCsvTemplate}
                        >
                            Baixar modelo CSV
                        </Button>
                        <div className="space-y-1.5">
                            <Label htmlFor="csv-import-file">Arquivo CSV</Label>
                            <Input
                                id="csv-import-file"
                                type="file"
                                accept=".csv,text/csv"
                                onChange={(e) =>
                                    setCsvFile(e.target.files?.[0] ?? null)
                                }
                            />
                        </div>
                        {importResult && (
                            <div className="space-y-1 rounded-md border border-border/70 p-3 text-xs">
                                <p className="font-medium text-status-approved">
                                    Importados: {importResult.created}
                                </p>
                                {importResult.errors.length > 0 && (
                                    <div className="space-y-0.5 text-destructive">
                                        {importResult.errors.map((err) => (
                                            <p key={`${err.row}-${err.error}`}>
                                                Linha {err.row}: {err.error}
                                            </p>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setImportOpen(false)}
                        >
                            Fechar
                        </Button>
                        <Button
                            type="button"
                            disabled={importing || !csvFile}
                            onClick={() => void handleImportCsv()}
                        >
                            {importing ? 'Importando...' : 'Importar CSV'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <AlertDialog
                open={Boolean(deletingUser)}
                onOpenChange={(open) => {
                    if (!open) setDeletingUser(null)
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Remover usuário?</AlertDialogTitle>
                        <AlertDialogDescription>
                            A conta de {deletingUser?.name} será excluída
                            permanentemente.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => void handleConfirmDelete()}
                        >
                            Remover
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
