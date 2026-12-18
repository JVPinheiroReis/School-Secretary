'use client'

import {
    Check,
    FileCheck2,
    FileDown,
    FileSignature,
    FileUp,
    Plus,
    X,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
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
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ROUTES } from '@/config'
import { useGroups } from '@/hooks/useGroup'
import { useStudents } from '@/hooks/useStudents'
import { useUser } from '@/hooks/useUser'
import { formatDateBr } from '@/lib/formatters'
import api from '@/services/api'
import type { ContractProps } from '@/types/contract'
import type { GuardianProps } from '@/types/guardian'
import { UserRole } from '@/types/user'
import { openPdfInline } from '@/utils/download-file'

interface EnrollmentDocProps {
    id: number
    enrollment: number
    document_type: 'RG' | 'RESIDENCE_PROOF' | 'ACADEMIC_HISTORY' | 'OTHER'
    file: string
    uploaded_at: string
}

interface EnrollmentProps {
    id: number
    student: number
    student_details?: { id: number; full_name: string }
    group: number
    group_details?: { id: number; full_name: string }
    year: number
    status: 'PENDING' | 'APPROVED' | 'REJECTED'
    enrollment_date: string
    is_reenrollment: boolean
    documents?: EnrollmentDocProps[]
}

const DOC_TYPE_LABELS: Record<string, string> = {
    RG: 'RG / Documento',
    RESIDENCE_PROOF: 'Comprovante de Residência',
    ACADEMIC_HISTORY: 'Histórico Escolar',
    OTHER: 'Outro',
}

const ENROLLMENT_STATUS_META: Record<
    string,
    { label: string; className: string }
> = {
    PENDING: { label: 'Pendente', className: 'text-status-recovery' },
    APPROVED: { label: 'Aprovada', className: 'text-status-approved' },
    REJECTED: { label: 'Recusada', className: 'text-status-failed' },
}

export default function EnrollmentsPage() {
    const { data: userInfo, loading: loadingUser } = useUser()
    const isStaff =
        userInfo?.role === UserRole.STAFF ||
        userInfo?.role === UserRole.SUPERUSER
    const isGuardian = userInfo?.role === UserRole.GUARDIAN
    const canView = userInfo?.role && userInfo.role !== UserRole.PROFESSOR

    const { groups } = useGroups()
    const { data: students } = useStudents(isStaff)

    const [enrollments, setEnrollments] = useState<EnrollmentProps[]>([])
    const [contracts, setContracts] = useState<ContractProps[]>([])
    const [loading, setLoading] = useState(true)

    // New enrollment / re-enrollment modal
    const [enrollOpen, setEnrollOpen] = useState(false)
    const [studentId, setStudentId] = useState('')
    const [groupId, setGroupId] = useState('')
    const [year, setYear] = useState(String(new Date().getFullYear() + 1))
    const [rgFile, setRgFile] = useState<File | null>(null)
    const [residenceFile, setResidenceFile] = useState<File | null>(null)
    const [historyFile, setHistoryFile] = useState<File | null>(null)
    const [savingEnroll, setSavingEnroll] = useState(false)

    // Upload extra doc modal
    const [uploadTarget, setUploadTarget] = useState<EnrollmentProps | null>(
        null,
    )
    const [uploadType, setUploadType] = useState('RG')
    const [uploadFile, setUploadFile] = useState<File | null>(null)
    const [uploading, setUploading] = useState(false)

    const loadAll = useCallback(async () => {
        setLoading(true)
        try {
            const [enrollRes, contractRes] = await Promise.all([
                api.get<EnrollmentProps[]>(ROUTES.ENROLLMENTS),
                api.get<ContractProps[]>(ROUTES.CONTRACTS),
            ])
            setEnrollments(Array.isArray(enrollRes.data) ? enrollRes.data : [])
            setContracts(
                Array.isArray(contractRes.data) ? contractRes.data : [],
            )
        } catch {
            toast.error('Não foi possível carregar matrículas e contratos.')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        if (!loadingUser && canView) {
            void loadAll()
        } else if (!loadingUser) {
            setLoading(false)
        }
    }, [loadingUser, canView, loadAll])

    const handleSubmitEnrollment = async () => {
        const targetStudent = isGuardian
            ? (userInfo?.profile_details as GuardianProps | undefined)?.student
            : Number(studentId)

        if (!targetStudent || !groupId) {
            toast.error('Selecione o estudante e a turma desejada.')
            return
        }

        setSavingEnroll(true)
        try {
            const res = await api.post<EnrollmentProps>(ROUTES.ENROLLMENTS, {
                student: targetStudent,
                group: Number(groupId),
                year: Number(year),
                is_reenrollment: true,
            })
            const enrollmentId = res.data.id

            const uploads: [string, File | null][] = [
                ['RG', rgFile],
                ['RESIDENCE_PROOF', residenceFile],
                ['ACADEMIC_HISTORY', historyFile],
            ]
            for (const [docType, file] of uploads) {
                if (file) {
                    const fd = new FormData()
                    fd.append('enrollment', String(enrollmentId))
                    fd.append('document_type', docType)
                    fd.append('file', file)
                    await api.post(ROUTES.ENROLLMENT_DOCUMENTS, fd, {
                        headers: { 'Content-Type': 'multipart/form-data' },
                    })
                }
            }

            toast.success('Solicitação de matrícula enviada com sucesso.')
            setEnrollOpen(false)
            setRgFile(null)
            setResidenceFile(null)
            setHistoryFile(null)
            void loadAll()
        } catch {
            toast.error('Não foi possível registrar a matrícula.')
        } finally {
            setSavingEnroll(false)
        }
    }

    const handleUploadSingleDoc = async () => {
        if (!uploadTarget || !uploadFile) {
            toast.error('Selecione um arquivo para envio.')
            return
        }
        setUploading(true)
        try {
            const fd = new FormData()
            fd.append('enrollment', String(uploadTarget.id))
            fd.append('document_type', uploadType)
            fd.append('file', uploadFile)
            await api.post(ROUTES.ENROLLMENT_DOCUMENTS, fd, {
                headers: { 'Content-Type': 'multipart/form-data' },
            })
            toast.success('Documento anexado.')
            setUploadTarget(null)
            setUploadFile(null)
            void loadAll()
        } catch {
            toast.error('Não foi possível anexar o documento.')
        } finally {
            setUploading(false)
        }
    }

    const handleDecision = async (id: number, action: 'approve' | 'reject') => {
        try {
            const template =
                action === 'approve'
                    ? ROUTES.ENROLLMENT_APPROVE
                    : ROUTES.ENROLLMENT_REJECT
            await api.post(template.replace('{id}', String(id)))
            toast.success(
                action === 'approve'
                    ? 'Matrícula aprovada e turma atualizada.'
                    : 'Solicitação de matrícula recusada.',
            )
            void loadAll()
        } catch {
            toast.error('Não foi possível processar a decisão.')
        }
    }

    if (loadingUser || loading) return <FullScreenLoading />

    if (!canView) {
        return (
            <div className="min-w-0 space-y-6">
                <PageHeader
                    title="Matrículas e Contratos"
                    description="Módulo disponível para secretaria, responsáveis e estudantes."
                />
                <Card variant="institutional">
                    <CardContent className="py-8 text-sm text-muted-foreground">
                        Este módulo não está disponível para o perfil docente.
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
        <div className="min-w-0 space-y-6">
            <PageHeader
                title="Matrículas e Contratos"
                description="Rematrícula online com envio de documentos, aprovação pela secretaria e download de contratos educacionais em PDF."
                actions={
                    isStaff || isGuardian ? (
                        <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                                setGroupId(
                                    groups[0] ? String(groups[0].id) : '',
                                )
                                setStudentId(
                                    students[0] ? String(students[0].id) : '',
                                )
                                setEnrollOpen(true)
                            }}
                        >
                            <Plus className="size-4" />
                            <span>
                                {isGuardian
                                    ? 'Solicitar Rematrícula'
                                    : 'Nova Matrícula'}
                            </span>
                        </Button>
                    ) : undefined
                }
            />

            <Tabs defaultValue="enrollments" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="enrollments" className="gap-1.5">
                        <FileCheck2 className="size-4" />
                        <span>Matrículas ({enrollments.length})</span>
                    </TabsTrigger>
                    <TabsTrigger value="contracts" className="gap-1.5">
                        <FileSignature className="size-4" />
                        <span>Contratos ({contracts.length})</span>
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="enrollments">
                    <Card variant="institutional">
                        <CardHeader>
                            <CardTitle className="text-base">
                                Solicitações de Matrícula e Rematrícula
                            </CardTitle>
                            <CardDescription>
                                Acompanhe o status, documentos anexados e
                                aprovações
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="overflow-x-auto">
                            {enrollments.length === 0 ? (
                                <p className="py-8 text-center text-sm text-muted-foreground">
                                    Nenhuma matrícula registrada.
                                </p>
                            ) : (
                                <Table bordered>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Estudante</TableHead>
                                            <TableHead>Turma</TableHead>
                                            <TableHead className="w-20 text-center">
                                                Ano
                                            </TableHead>
                                            <TableHead>Documentos</TableHead>
                                            <TableHead className="w-28">
                                                Situação
                                            </TableHead>
                                            <TableHead className="w-44 text-right">
                                                Ações
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {enrollments.map((item) => {
                                            const meta =
                                                ENROLLMENT_STATUS_META[
                                                    item.status
                                                ] ??
                                                ENROLLMENT_STATUS_META.PENDING
                                            return (
                                                <TableRow key={item.id}>
                                                    <TableCell className="font-medium">
                                                        {item.student_details
                                                            ?.full_name ??
                                                            `Aluno #${item.student}`}
                                                    </TableCell>
                                                    <TableCell>
                                                        {item.group_details
                                                            ?.full_name ??
                                                            `Turma #${item.group}`}
                                                    </TableCell>
                                                    <TableCell className="text-center tabular-nums">
                                                        {item.year}
                                                    </TableCell>
                                                    <TableCell className="whitespace-normal text-xs">
                                                        {(item.documents
                                                            ?.length ?? 0) ===
                                                        0 ? (
                                                            <span className="text-muted-foreground">
                                                                Nenhum anexo
                                                            </span>
                                                        ) : (
                                                            <div className="flex flex-wrap gap-2">
                                                                {item.documents?.map(
                                                                    (doc) => (
                                                                        <a
                                                                            key={
                                                                                doc.id
                                                                            }
                                                                            href={
                                                                                doc.file
                                                                            }
                                                                            target="_blank"
                                                                            rel="noreferrer"
                                                                            className="font-medium text-primary hover:underline"
                                                                        >
                                                                            {DOC_TYPE_LABELS[
                                                                                doc
                                                                                    .document_type
                                                                            ] ??
                                                                                doc.document_type}
                                                                        </a>
                                                                    ),
                                                                )}
                                                            </div>
                                                        )}
                                                    </TableCell>
                                                    <TableCell>
                                                        <span
                                                            className={`font-medium ${meta.className}`}
                                                        >
                                                            {meta.label}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="inline-flex items-center justify-end gap-1.5">
                                                            {(isGuardian ||
                                                                isStaff) && (
                                                                <Button
                                                                    type="button"
                                                                    variant="outline"
                                                                    size="xs"
                                                                    onClick={() =>
                                                                        setUploadTarget(
                                                                            item,
                                                                        )
                                                                    }
                                                                >
                                                                    <FileUp className="size-3.5" />
                                                                    <span>
                                                                        Doc
                                                                    </span>
                                                                </Button>
                                                            )}
                                                            {isStaff &&
                                                                item.status ===
                                                                    'PENDING' && (
                                                                    <>
                                                                        <Button
                                                                            type="button"
                                                                            size="xs"
                                                                            onClick={() =>
                                                                                void handleDecision(
                                                                                    item.id,
                                                                                    'approve',
                                                                                )
                                                                            }
                                                                        >
                                                                            <Check className="size-3.5" />
                                                                            <span>
                                                                                Aprovar
                                                                            </span>
                                                                        </Button>
                                                                        <Button
                                                                            type="button"
                                                                            variant="ghost"
                                                                            size="xs"
                                                                            aria-label="Recusar matrícula"
                                                                            onClick={() =>
                                                                                void handleDecision(
                                                                                    item.id,
                                                                                    'reject',
                                                                                )
                                                                            }
                                                                            className="text-muted-foreground hover:text-destructive"
                                                                        >
                                                                            <X className="size-3.5" />
                                                                        </Button>
                                                                    </>
                                                                )}
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        })}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="contracts">
                    <Card variant="institutional">
                        <CardHeader>
                            <CardTitle className="text-base">
                                Contratos Educacionais
                            </CardTitle>
                            <CardDescription>
                                Contratos de prestação de serviços educacionais
                                disponíveis em PDF
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="overflow-x-auto">
                            {contracts.length === 0 ? (
                                <p className="py-8 text-center text-sm text-muted-foreground">
                                    Nenhum contrato cadastrado.
                                </p>
                            ) : (
                                <Table bordered>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Estudante</TableHead>
                                            <TableHead>Responsável</TableHead>
                                            <TableHead className="w-32">
                                                Emissão
                                            </TableHead>
                                            <TableHead className="w-40 text-right">
                                                Documento
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {contracts.map((contract) => (
                                            <TableRow key={contract.id}>
                                                <TableCell className="font-medium">
                                                    {contract.student_details
                                                        ?.full_name ??
                                                        `Aluno #${contract.student}`}
                                                </TableCell>
                                                <TableCell>
                                                    {contract.guardian_details
                                                        ?.full_name ??
                                                        `Resp. #${contract.guardian}`}
                                                </TableCell>
                                                <TableCell className="tabular-nums text-muted-foreground">
                                                    {formatDateBr(
                                                        contract.created_at,
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="xs"
                                                        onClick={() =>
                                                            void openPdfInline(
                                                                ROUTES.CONTRACT_DOWNLOAD.replace(
                                                                    '{id}',
                                                                    String(
                                                                        contract.id,
                                                                    ),
                                                                ),
                                                                `contrato-${contract.id}.pdf`,
                                                            )
                                                        }
                                                    >
                                                        <FileDown className="size-3.5" />
                                                        <span>
                                                            Baixar Contrato PDF
                                                        </span>
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {/* Request Enrollment / Re-enrollment Modal */}
            <Dialog open={enrollOpen} onOpenChange={setEnrollOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            Solicitação de Matrícula / Rematrícula
                        </DialogTitle>
                        <DialogDescription>
                            Envie os documentos obrigatórios para análise da
                            secretaria.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        {isStaff && (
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
                        )}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label>Turma Pretendida</Label>
                                <Select
                                    value={groupId}
                                    onValueChange={setGroupId}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecione" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {groups.map((g) => (
                                            <SelectItem
                                                key={g.id}
                                                value={String(g.id)}
                                            >
                                                {g.full_name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label>Ano Letivo</Label>
                                <Input
                                    type="number"
                                    value={year}
                                    onChange={(e) => setYear(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label>RG / Documento de Identidade</Label>
                            <Input
                                type="file"
                                accept=".pdf,.png,.jpg,.jpeg"
                                onChange={(e) =>
                                    setRgFile(e.target.files?.[0] ?? null)
                                }
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Comprovante de Residência</Label>
                            <Input
                                type="file"
                                accept=".pdf,.png,.jpg,.jpeg"
                                onChange={(e) =>
                                    setResidenceFile(
                                        e.target.files?.[0] ?? null,
                                    )
                                }
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Histórico Escolar Anterior</Label>
                            <Input
                                type="file"
                                accept=".pdf,.png,.jpg,.jpeg"
                                onChange={(e) =>
                                    setHistoryFile(e.target.files?.[0] ?? null)
                                }
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setEnrollOpen(false)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            disabled={savingEnroll}
                            onClick={() => void handleSubmitEnrollment()}
                        >
                            {savingEnroll
                                ? 'Enviando...'
                                : 'Enviar solicitação'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Extra Document Upload Modal */}
            <Dialog
                open={Boolean(uploadTarget)}
                onOpenChange={(open) => {
                    if (!open) setUploadTarget(null)
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Anexar Documento à Matrícula</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="space-y-1.5">
                            <Label>Tipo de Documento</Label>
                            <Select
                                value={uploadType}
                                onValueChange={setUploadType}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {Object.entries(DOC_TYPE_LABELS).map(
                                        ([val, lbl]) => (
                                            <SelectItem key={val} value={val}>
                                                {lbl}
                                            </SelectItem>
                                        ),
                                    )}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label>Arquivo (PDF ou Imagem)</Label>
                            <Input
                                type="file"
                                accept=".pdf,.png,.jpg,.jpeg"
                                onChange={(e) =>
                                    setUploadFile(e.target.files?.[0] ?? null)
                                }
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setUploadTarget(null)}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            disabled={uploading}
                            onClick={() => void handleUploadSingleDoc()}
                        >
                            {uploading ? 'Enviando...' : 'Anexar'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
