import { formatCep, formatCpf, formatDateBr } from '@/lib/formatters'
import { getRoleLabel } from '@/lib/school'
import type { GuardianProps } from '@/types/guardian'
import type { UserProps } from '@/types/user'
import { UserDetailItem } from './UserDetailItem'
import { UserDetailSection } from './UserDetailSection'
import { UserInfoCardLayout } from './UserInfoCardLayout'

export function GuardianInfoCard({
    data,
    className,
}: {
    data: UserProps
    className?: string
}) {
    const profile = data.profile_details as GuardianProps | undefined
    const displayName = profile?.full_name || data.name

    return (
        <UserInfoCardLayout
            title="Informações do Responsável"
            name={displayName}
            email={data.email}
            role={data.role}
            isActive={data.is_active ?? true}
            photoUrl={profile?.photoUrl}
            metaLabel={
                profile?.student_details ? 'Matrícula vinculada' : undefined
            }
            metaValue={profile?.student_details?.registration_number}
            className={className}
        >
            <UserDetailSection title="Dados Pessoais e Contato" first>
                <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                    <UserDetailItem
                        label="E-mail institucional"
                        value={data.email}
                    />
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
                        label="CEP / Endereço"
                        value={formatCep(profile?.address)}
                    />
                    <UserDetailItem
                        label="Vínculo"
                        value={getRoleLabel(data.role)}
                    />
                </dl>
            </UserDetailSection>

            {profile?.student_details && (
                <UserDetailSection title="Estudante Vinculado">
                    <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                        <UserDetailItem
                            label="Responsável por"
                            value={profile.student_details.full_name}
                        />
                        <UserDetailItem
                            label="Matrícula do estudante"
                            value={profile.student_details.registration_number}
                            mono
                        />
                    </dl>
                </UserDetailSection>
            )}
        </UserInfoCardLayout>
    )
}
