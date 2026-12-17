import { formatCep, formatCpf, formatDateBr } from '@/lib/formatters'
import { getRoleLabel } from '@/lib/school'
import type { ProfessorProps } from '@/types/professor'
import type { UserProps } from '@/types/user'
import { UserDetailItem } from './UserDetailItem'
import { UserDetailSection } from './UserDetailSection'
import { UserInfoCardLayout } from './UserInfoCardLayout'

export function ProfessorInfoCard({
    data,
    className,
}: {
    data: UserProps
    className?: string
}) {
    const profile = data.profile_details as ProfessorProps | undefined
    const displayName = profile?.full_name || data.name

    return (
        <UserInfoCardLayout
            title="Informações do Professor"
            name={displayName}
            email={data.email}
            role={data.role}
            isActive={data.is_active ?? true}
            photoUrl={profile?.photoUrl}
            metaLabel={profile?.subject_details ? 'Disciplina' : undefined}
            metaValue={
                profile?.subject_details?.short_name ||
                profile?.subject_details?.full_name
            }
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

            {profile?.subject_details && (
                <UserDetailSection title="Atuação Docente">
                    <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-3">
                        <UserDetailItem
                            label="Disciplina titular"
                            value={profile.subject_details.full_name}
                        />
                        <UserDetailItem
                            label="Sigla"
                            value={profile.subject_details.short_name}
                            mono
                        />
                        <UserDetailItem
                            label="Código da disciplina"
                            value={profile.subject_details.id}
                            mono
                        />
                    </dl>
                </UserDetailSection>
            )}
        </UserInfoCardLayout>
    )
}
