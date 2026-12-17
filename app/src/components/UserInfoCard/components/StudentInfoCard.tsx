import { formatCep, formatCpf, formatDateBr } from '@/lib/formatters'
import { getRoleLabel } from '@/lib/school'
import type { StudentProps } from '@/types/student'
import type { UserProps } from '@/types/user'
import { UserDetailItem } from './UserDetailItem'
import { UserDetailSection } from './UserDetailSection'
import { UserInfoCardLayout } from './UserInfoCardLayout'

export function StudentInfoCard({
    data,
    className,
}: {
    data: UserProps
    className?: string
}) {
    const profile = data.profile_details as StudentProps | undefined
    const displayName = profile?.full_name || data.name

    return (
        <UserInfoCardLayout
            title="Informações do Aluno"
            name={displayName}
            email={data.email}
            role={data.role}
            isActive={data.is_active ?? true}
            photoUrl={profile?.photoUrl}
            metaLabel={profile?.registration_number ? 'Matrícula' : undefined}
            metaValue={profile?.registration_number}
            className={className}
        >
            <UserDetailSection title="Vínculo Acadêmico" first>
                <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                    <UserDetailItem
                        label="Matrícula"
                        value={profile?.registration_number}
                        mono
                    />
                    <UserDetailItem
                        label="Turma"
                        value={profile?.group_details?.full_name}
                    />
                    <UserDetailItem
                        label="Vínculo"
                        value={getRoleLabel(data.role)}
                    />
                </dl>
            </UserDetailSection>

            <UserDetailSection title="Dados Pessoais e Contato">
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
                </dl>
            </UserDetailSection>

            {profile?.guardians_details &&
                profile.guardians_details.length > 0 && (
                    <UserDetailSection title="Responsáveis Vinculados">
                        <div className="divide-y divide-border/70 border-y border-border/70">
                            {profile.guardians_details.map((guardian) => (
                                <div
                                    key={`${guardian.full_name}-${guardian.phone_number}`}
                                    className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <span className="text-sm font-medium text-foreground">
                                        {guardian.full_name}
                                    </span>
                                    <span className="text-sm text-muted-foreground tabular-nums">
                                        {guardian.phone_number}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </UserDetailSection>
                )}
        </UserInfoCardLayout>
    )
}
