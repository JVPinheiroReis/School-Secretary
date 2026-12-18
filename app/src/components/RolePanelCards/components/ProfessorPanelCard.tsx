import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ButtonGridCard } from '@/components/ButtonGridCard'
import { NAVIGATION } from '@/config'
import { useUser } from '@/hooks/useUser'
import type { DashboardLink } from '@/types/dashboardLink'
import type { ProfessorProps } from '@/types/professor'
import { RolePanelCardLayout } from './RolePanelCardLayout'

const professorActions: DashboardLink[] = [
    { title: 'Diário de Classe', url: NAVIGATION.DIARY },
    { title: 'Desempenho e Alertas', url: NAVIGATION.PERFORMANCE },
    { title: 'Histórico Escolar', url: NAVIGATION.ACADEMIC_RECORD },
    { title: 'Planejamento Semanal', url: NAVIGATION.WEEK_PLANNING },
    { title: 'Horários', url: NAVIGATION.LESSONS },
    { title: 'Atividades', url: NAVIGATION.AGENDA },
]

export function ProfessorPanelCard() {
    const router = useRouter()
    const { data: userInfo } = useUser()
    const profile = userInfo?.profile_details as ProfessorProps | undefined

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

    if (!profile) {
        return null
    }

    return (
        <RolePanelCardLayout title="Painel do Professor">
            <ButtonGridCard
                embedded
                header="Ações do Professor"
                description="Atalhos para rotina docente e turmas"
                data={professorActions}
                handleClick={handleClick}
            />
        </RolePanelCardLayout>
    )
}
