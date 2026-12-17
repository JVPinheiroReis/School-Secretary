import {
    formatAccountId,
    formatCep,
    formatCpf,
    formatDateBr,
} from '@/lib/formatters'
import { getRoleLabel } from '@/lib/school'
import { type UserProps, UserRole } from '@/types/user'
import { UserDetailItem } from './UserDetailItem'
import { UserDetailSection } from './UserDetailSection'
import { UserInfoCardLayout } from './UserInfoCardLayout'

type StaffProfileDetails = {
    full_name?: string
    photoUrl?: string
    phone_number?: string
    cpf?: string
    birthday?: string
    address?: string
}

export function StaffInfoCard({
    data,
    className,
}: {
    data: UserProps
    className?: string
}) {
    const profile = data.profile_details as StaffProfileDetails | undefined
    const displayName = profile?.full_name || data.name
    const isSuperuser = data.role === UserRole.SUPERUSER || data.is_superuser
    const hasPersonalDetails = Boolean(
        profile?.phone_number ||
            profile?.cpf ||
            profile?.birthday ||
            profile?.address,
    )

    return (
        <UserInfoCardLayout
            title="Informações do Funcionário"
            name={displayName}
            email={data.email}
            role={data.role}
            isActive={data.is_active ?? true}
            photoUrl={profile?.photoUrl}
            metaLabel="Identificador"
            metaValue={formatAccountId(data.id)}
            className={className}
        >
            <UserDetailSection title="Acesso e Permissões" first>
                <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                    <UserDetailItem
                        label="E-mail institucional"
                        value={data.email}
                    />
                    <UserDetailItem
                        label="Perfil de acesso"
                        value={getRoleLabel(data.role)}
                    />
                    <UserDetailItem
                        label="Situação da conta"
                        value={data.is_active === false ? 'Inativa' : 'Ativa'}
                        tone={data.is_active === false ? 'failed' : 'approved'}
                    />
                    <UserDetailItem
                        label="Escopo administrativo"
                        value={
                            isSuperuser
                                ? 'Administração geral do sistema'
                                : data.is_staff
                                  ? 'Gestão da secretaria escolar'
                                  : 'Acesso padrão'
                        }
                    />
                    <UserDetailItem
                        label="Acesso ao painel administrativo"
                        value={
                            data.is_staff || isSuperuser
                                ? 'Habilitado'
                                : 'Restrito'
                        }
                    />
                    <UserDetailItem
                        label="Registro do usuário"
                        value={formatAccountId(data.id)}
                        mono
                    />
                </dl>
            </UserDetailSection>

            {hasPersonalDetails && (
                <UserDetailSection title="Dados Pessoais e Contato">
                    <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                        <UserDetailItem
                            label="Telefone"
                            value={profile?.phone_number}
                        />
                        <UserDetailItem
                            label="CPF"
                            value={formatCpf(profile?.cpf)}
                            mono
                        />
                        <UserDetailItem
                            label="Data de nascimento"
                            value={formatDateBr(profile?.birthday)}
                        />
                        <UserDetailItem
                            label="Endereço / CEP"
                            value={formatCep(profile?.address)}
                        />
                    </dl>
                </UserDetailSection>
            )}
        </UserInfoCardLayout>
    )
}
