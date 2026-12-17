'use client'

import type React from 'react'
import { OfficialDocumentSheet } from '@/components/school/OfficialDocumentSheet'
import { PageHeader } from '@/components/school/PageHeader'
import { UserInfoCard } from '@/components/UserInfoCard'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import UserProfile from '@/components/user/UserProfile'
import { useUser } from '@/hooks/useUser'
import { getRoleLabel, SCHOOL_INFO } from '@/lib/school'

const ProfilePage: React.FC = () => {
    const { data: userInfo } = useUser()
    const displayName = userInfo?.profile_details?.full_name || userInfo?.name

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Conta Institucional"
                badge={userInfo ? getRoleLabel(userInfo.role) : undefined}
                title="Meu Perfil"
                description="Consulte seus dados cadastrais, informações de vínculo escolar e ficha oficial imprimível."
            />

            <Tabs defaultValue="overview">
                <TabsList>
                    <TabsTrigger value="overview">Dados Cadastrais</TabsTrigger>
                    <TabsTrigger value="document">
                        Ficha Oficial (Impressão)
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-6">
                    <UserProfile />
                    {userInfo && <UserInfoCard data={userInfo} />}
                </TabsContent>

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
                                    value: userInfo.is_active
                                        ? 'Ativo'
                                        : 'Inativo',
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
                        <UserProfile />
                    )}
                </TabsContent>
            </Tabs>
        </div>
    )
}

export default ProfilePage
