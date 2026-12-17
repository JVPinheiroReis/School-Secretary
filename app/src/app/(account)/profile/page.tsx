'use client'

import { Building2, CalendarDays, FileText, Mail, Phone } from 'lucide-react'
import type React from 'react'
import { useState } from 'react'
import { FullScreenError } from '@/components/FullScreenError'
import { OfficialDocumentSheet } from '@/components/school/OfficialDocumentSheet'
import { PageHeader } from '@/components/school/PageHeader'
import { UserInfoCard } from '@/components/UserInfoCard'
import { Button } from '@/components/ui/button'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DigitalStudentCard } from '@/components/user/DigitalStudentCard'
import { SecuritySettingsCard } from '@/components/user/SecuritySettingsCard'
import { useUser } from '@/hooks/useUser'
import { formatAccountId } from '@/lib/formatters'
import { getRoleLabel, SCHOOL_INFO } from '@/lib/school'
import type { StudentProps } from '@/types/student'
import { UserRole } from '@/types/user'

const ProfilePage: React.FC = () => {
    const { data: userInfo, loading, error, refetch } = useUser()
    const [activeTab, setActiveTab] = useState<
        'overview' | 'security' | 'card' | 'document'
    >('overview')
    const studentProfile =
        userInfo?.role === UserRole.STUDENT
            ? (userInfo.profile_details as StudentProps | undefined)
            : undefined

    if (error && !userInfo) {
        return <FullScreenError error={error} />
    }

    const displayName = userInfo?.profile_details?.full_name || userInfo?.name
    const isActive = userInfo ? userInfo.is_active !== false : true

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Conta Institucional"
                badge={userInfo ? getRoleLabel(userInfo.role) : undefined}
                title="Meu Perfil"
                description="Consulte seus dados cadastrais, permissões de acesso e emita sua ficha institucional."
                actions={
                    userInfo ? (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                                setActiveTab(
                                    activeTab === 'document'
                                        ? 'overview'
                                        : 'document',
                                )
                            }
                        >
                            <FileText className="size-4" strokeWidth={1.75} />
                            <span>
                                {activeTab === 'document'
                                    ? 'Voltar aos Dados'
                                    : 'Ficha Oficial'}
                            </span>
                        </Button>
                    ) : undefined
                }
            />

            <Tabs
                value={activeTab}
                onValueChange={(value) =>
                    setActiveTab(
                        value as 'overview' | 'security' | 'card' | 'document',
                    )
                }
            >
                <TabsList>
                    <TabsTrigger value="overview">Dados Cadastrais</TabsTrigger>
                    <TabsTrigger value="security">Segurança</TabsTrigger>
                    {studentProfile && (
                        <TabsTrigger value="card">
                            Carteirinha Digital
                        </TabsTrigger>
                    )}
                    <TabsTrigger value="document">
                        Ficha Oficial (Impressão)
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="overview">
                    {loading ? (
                        <Card className="w-full">
                            <CardContent className="space-y-6 py-6">
                                <div className="flex items-center gap-4">
                                    <Skeleton className="size-14 rounded-full" />
                                    <div className="space-y-2">
                                        <Skeleton className="h-5 w-44" />
                                        <Skeleton className="h-3.5 w-64" />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                    <Skeleton className="h-12 w-full" />
                                    <Skeleton className="h-12 w-full" />
                                    <Skeleton className="h-12 w-full" />
                                </div>
                            </CardContent>
                        </Card>
                    ) : userInfo ? (
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                            <div className="lg:col-span-8">
                                <UserInfoCard data={userInfo} />
                            </div>

                            <aside className="space-y-6 lg:col-span-4">
                                <Card variant="institutional">
                                    <CardHeader>
                                        <CardTitle className="text-base">
                                            Vínculo Institucional
                                        </CardTitle>
                                        <CardDescription>
                                            Contexto ativo no portal escolar
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4 text-sm">
                                        <dl className="space-y-3.5">
                                            <div className="flex items-start gap-3">
                                                <Building2
                                                    className="mt-0.5 size-4 shrink-0 text-primary"
                                                    strokeWidth={1.75}
                                                />
                                                <div>
                                                    <dt className="text-xs font-medium text-muted-foreground">
                                                        Instituição
                                                    </dt>
                                                    <dd className="font-medium text-foreground">
                                                        {SCHOOL_INFO.name}
                                                    </dd>
                                                </div>
                                            </div>
                                            <div className="flex items-start gap-3">
                                                <CalendarDays
                                                    className="mt-0.5 size-4 shrink-0 text-primary"
                                                    strokeWidth={1.75}
                                                />
                                                <div>
                                                    <dt className="text-xs font-medium text-muted-foreground">
                                                        Período letivo vigente
                                                    </dt>
                                                    <dd className="font-medium text-foreground">
                                                        Ano Letivo{' '}
                                                        {
                                                            SCHOOL_INFO.academicYear
                                                        }{' '}
                                                        ·{' '}
                                                        {
                                                            SCHOOL_INFO.currentTerm
                                                        }
                                                    </dd>
                                                </div>
                                            </div>
                                        </dl>

                                        <div className="border-t border-border/70 pt-4 text-xs leading-relaxed text-muted-foreground">
                                            <p className="font-semibold text-foreground">
                                                Precisa atualizar algum dado?
                                            </p>
                                            <p className="mt-1">
                                                Alterações cadastrais são
                                                realizadas pela{' '}
                                                {SCHOOL_INFO.shortName} durante
                                                o horário de atendimento (
                                                {SCHOOL_INFO.serviceHours}).
                                            </p>
                                            <div className="mt-3 space-y-1.5 text-foreground/85">
                                                <div className="flex items-center gap-2">
                                                    <Mail className="size-3.5 text-primary" />
                                                    <span className="break-all">
                                                        {SCHOOL_INFO.email}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2 tabular-nums">
                                                    <Phone className="size-3.5 text-primary" />
                                                    <span>
                                                        {SCHOOL_INFO.phone}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </aside>
                        </div>
                    ) : (
                        <Card>
                            <CardContent className="py-10 text-center text-sm text-muted-foreground">
                                Nenhuma informação de perfil disponível no
                                momento.
                            </CardContent>
                        </Card>
                    )}
                </TabsContent>

                <TabsContent value="security">
                    {userInfo ? (
                        <SecuritySettingsCard
                            user={userInfo}
                            onUpdated={() => void refetch()}
                        />
                    ) : (
                        <Card>
                            <CardContent className="py-10 text-center text-sm text-muted-foreground">
                                Carregue seu perfil para gerenciar senha e
                                segurança.
                            </CardContent>
                        </Card>
                    )}
                </TabsContent>

                {studentProfile && (
                    <TabsContent value="card">
                        <DigitalStudentCard studentId={studentProfile.id} />
                    </TabsContent>
                )}

                <TabsContent value="document">
                    {userInfo ? (
                        <OfficialDocumentSheet
                            title="Ficha Cadastral Institucional"
                            subtitle={`Registro oficial do portal · ${getRoleLabel(userInfo.role)}`}
                            documentCode={`CAD-${SCHOOL_INFO.academicYear}-${String(userInfo.id).padStart(5, '0')}`}
                            metadata={[
                                {
                                    label: 'Nome Completo',
                                    value: displayName || 'Não informado',
                                },
                                {
                                    label: 'Identificador',
                                    value: formatAccountId(userInfo.id),
                                },
                                {
                                    label: 'E-mail Institucional',
                                    value: userInfo.email,
                                },
                                {
                                    label: 'Categoria / Vínculo',
                                    value: getRoleLabel(userInfo.role),
                                },
                                {
                                    label: 'Ano Letivo',
                                    value: `${SCHOOL_INFO.academicYear} · ${SCHOOL_INFO.currentTerm}`,
                                },
                                {
                                    label: 'Situação',
                                    value: isActive ? 'Ativa' : 'Inativa',
                                },
                            ]}
                        >
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                Este documento comprova o registro ativo do
                                titular na base da {SCHOOL_INFO.shortName} do{' '}
                                {SCHOOL_INFO.name}. Caso haja necessidade de
                                atualização de endereço, telefone ou dados de
                                responsáveis, procure o atendimento presencial
                                ou envie solicitação pelo e-mail{' '}
                                <span className="font-medium text-foreground">
                                    {SCHOOL_INFO.email}
                                </span>
                                .
                            </p>
                        </OfficialDocumentSheet>
                    ) : (
                        <Card>
                            <CardContent className="py-10 text-center text-sm text-muted-foreground">
                                Nenhuma informação disponível para emissão da
                                ficha oficial.
                            </CardContent>
                        </Card>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    )
}

export default ProfilePage
