import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ButtonGridCard } from '@/components/ButtonGridCard'
import { NAVIGATION } from '@/config'
import { useUser } from '@/hooks/useUser'
import type { DashboardLink } from '@/types/dashboardLink'
import { RolePanelCardLayout } from './RolePanelCardLayout'

const staffActions: DashboardLink[] = [
    { title: 'Diário de Classe', url: NAVIGATION.DIARY },
    { title: 'Desempenho e Alertas', url: NAVIGATION.PERFORMANCE },
    { title: 'Histórico e Ocorrências', url: NAVIGATION.ACADEMIC_RECORD },
    { title: 'Gerenciar Usuários', url: NAVIGATION.ADMIN_USERS },
    { title: 'Gestão de Alunos', url: NAVIGATION.ADMIN_STUDENTS_STUDENT },
    { title: 'Gestão de Professores', url: NAVIGATION.ADMIN_SCHOOL_PROFESSOR },
    { title: 'Gestão de Turmas', url: NAVIGATION.ADMIN_SCHOOL_GROUP },
    { title: 'Configurações do Sistema', url: NAVIGATION.ADMIN },
]

export function StaffPanelCard() {
    const router = useRouter()
    const { data: userInfo } = useUser()

    const handleClick = (item: DashboardLink) => {
        if (!userInfo) {
            toast.error('Não foi possível acessar as informações do usuário')
            return
        }
        if (item.url.startsWith('/')) {
            router.push(item.url)
        } else {
            window.location.href = item.url
        }
    }

    if (!userInfo) {
        return null
    }

    return (
        <RolePanelCardLayout title="Painel Administrativo">
            <ButtonGridCard
                embedded
                header="Ações Administrativas"
                description="Atalhos diretos para gestão da secretaria"
                data={staffActions}
                handleClick={handleClick}
            />
        </RolePanelCardLayout>
    )
}
