import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ButtonGridCard } from '@/components/ButtonGridCard'
import { NAVIGATION, ROUTES } from '@/config'
import { useUser } from '@/hooks/useUser'
import type { DashboardLink } from '@/types/dashboardLink'
import type { StudentProps } from '@/types/student'
import { openPdfInline } from '@/utils/download-file'
import { RolePanelCardLayout } from './RolePanelCardLayout'

const studentActions: DashboardLink[] = [
    { title: 'Histórico Acadêmico', url: NAVIGATION.ACADEMIC_RECORD },
    { title: 'Minhas Aulas', url: NAVIGATION.LESSONS },
    { title: 'Baixar Boletim', url: ROUTES.MY_GRADES },
    { title: 'Baixar Frequência', url: ROUTES.MY_PRESENCE },
    { title: 'Recursos de Aprendizagem', url: NAVIGATION.RESOURCES },
    { title: 'Eventos', url: NAVIGATION.EVENTS },
]

export function StudentPanelCard() {
    const router = useRouter()
    const { data: userInfo } = useUser()
    const profile = userInfo?.profile_details as StudentProps | undefined

    const handleClick = async (item: DashboardLink) => {
        if (!profile?.id) {
            toast.error(
                'Informações do estudante não encontradas para gerar o link.',
            )
            return
        }

        let url = item.url

        if (url.includes('{id}')) {
            url = url.replace('{id}', String(profile.id))
        }

        if (item.url === ROUTES.MY_GRADES || item.url === ROUTES.MY_PRESENCE) {
            await openPdfInline(url, `${item.title}-${profile.full_name}.pdf`)
        } else if (url.startsWith('/')) {
            router.push(url)
        } else {
            window.location.href = url
        }
    }

    if (!userInfo || !profile) {
        return null
    }

    return (
        <RolePanelCardLayout title="Painel do Estudante">
            <ButtonGridCard
                embedded
                header="Ações do Estudante"
                description="Acesso rápido às suas consultas e documentos"
                data={studentActions}
                handleClick={handleClick}
            />
        </RolePanelCardLayout>
    )
}
