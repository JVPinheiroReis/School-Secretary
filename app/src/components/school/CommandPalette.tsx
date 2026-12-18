'use client'

import {
    BarChart3,
    BookOpen,
    Building2,
    Calendar,
    CalendarCheck,
    ClipboardEdit,
    ClipboardList,
    Clock,
    CreditCard,
    FileCheck2,
    GraduationCap,
    Home,
    Inbox,
    Info,
    MessageSquare,
    Package,
    Search,
    Shield,
    ShieldCheck,
    User,
    UserCog,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
    CommandShortcut,
} from '@/components/ui/command'
import { NAVIGATION, ROUTES } from '@/config'
import { useUser } from '@/hooks/useUser'
import api from '@/services/api'
import { UserRole } from '@/types/user'

interface GlobalSearchResult {
    type: 'STUDENT' | 'EVENT' | 'AGENDA' | 'RESOURCE'
    id: number
    title: string
    subtitle: string
    href: string
}

interface CommandPaletteProps {
    open: boolean
    onOpenChange: (open: boolean) => void
}

interface PaletteEntry {
    title: string
    description: string
    href: string
    icon: typeof Home
    group: 'Navegação' | 'Acadêmico' | 'Gestão'
    external?: boolean
    blockedRoles?: UserRole[]
    shortcut?: string
}

const PALETTE_ITEMS: PaletteEntry[] = [
    {
        title: 'Início / Dashboard',
        description: 'Painel principal e indicadores do perfil',
        href: NAVIGATION.DASHBOARD,
        icon: Home,
        group: 'Navegação',
        shortcut: 'G I',
    },
    {
        title: 'Meu Perfil',
        description: 'Dados cadastrais e documentos',
        href: NAVIGATION.PROFILE,
        icon: User,
        group: 'Navegação',
        shortcut: 'G P',
    },
    {
        title: 'Notificações',
        description: 'Caixa de entrada e comunicados oficiais',
        href: NAVIGATION.INBOX,
        icon: Inbox,
        group: 'Navegação',
        shortcut: 'G N',
    },
    {
        title: 'Atividades e Agenda',
        description: 'Provas, trabalhos e calendário pedagógico',
        href: NAVIGATION.AGENDA,
        icon: ClipboardList,
        group: 'Acadêmico',
    },
    {
        title: 'Eventos e Calendário',
        description: 'Calendário acadêmico e eventos da escola',
        href: NAVIGATION.EVENTS,
        icon: Calendar,
        group: 'Acadêmico',
    },
    {
        title: 'Grade de Aulas',
        description: 'Horários semanais por turma',
        href: NAVIGATION.LESSONS,
        icon: Clock,
        group: 'Acadêmico',
        blockedRoles: [UserRole.STAFF],
    },
    {
        title: 'Histórico Acadêmico',
        description: 'Boletim, frequência, ocorrências e PDFs oficiais',
        href: NAVIGATION.ACADEMIC_RECORD,
        icon: GraduationCap,
        group: 'Acadêmico',
    },
    {
        title: 'Diário de Classe',
        description: 'Lançamento de notas bimestrais e chamada diária',
        href: NAVIGATION.DIARY,
        icon: ClipboardEdit,
        group: 'Acadêmico',
        blockedRoles: [UserRole.STUDENT, UserRole.GUARDIAN],
    },
    {
        title: 'Desempenho e Alertas',
        description:
            'Gráficos por turma, correlação e alerta de faltas (> 25%)',
        href: NAVIGATION.PERFORMANCE,
        icon: BarChart3,
        group: 'Acadêmico',
        blockedRoles: [UserRole.STUDENT, UserRole.GUARDIAN],
    },
    {
        title: 'Planejamento Semanal',
        description: 'Registro docente de conteúdos e objetivos',
        href: NAVIGATION.WEEK_PLANNING,
        icon: BookOpen,
        group: 'Acadêmico',
        blockedRoles: [UserRole.STUDENT, UserRole.GUARDIAN],
    },
    {
        title: 'Recursos e Acervo',
        description: 'Patrimônio, empréstimos e biblioteca',
        href: NAVIGATION.RESOURCES,
        icon: Package,
        group: 'Gestão',
        blockedRoles: [UserRole.GUARDIAN],
    },
    {
        title: 'Salas e Laboratórios',
        description: 'Catálogo e reservas de espaços com validação de conflito',
        href: NAVIGATION.ROOMS,
        icon: Building2,
        group: 'Gestão',
        blockedRoles: [UserRole.STUDENT, UserRole.GUARDIAN],
    },
    {
        title: 'Financeiro',
        description: 'Mensalidades, Pix/Boleto, recibos e relatórios PDF',
        href: NAVIGATION.FINANCE,
        icon: CreditCard,
        group: 'Gestão',
        blockedRoles: [UserRole.PROFESSOR],
    },
    {
        title: 'Matrículas e Contratos',
        description: 'Rematrícula online, upload de documentos e contratos PDF',
        href: NAVIGATION.ENROLLMENTS,
        icon: FileCheck2,
        group: 'Gestão',
        blockedRoles: [UserRole.PROFESSOR],
    },
    {
        title: 'Reuniões de Pais',
        description: 'Agendamento de atendimento individual com professores',
        href: NAVIGATION.MEETINGS,
        icon: CalendarCheck,
        group: 'Gestão',
        blockedRoles: [UserRole.STUDENT],
    },
    {
        title: 'Chamados à Secretaria',
        description: 'Protocolo interno para documentos e atendimento',
        href: NAVIGATION.TICKETS,
        icon: MessageSquare,
        group: 'Gestão',
    },
    {
        title: 'Gestão de Usuários',
        description: 'Contas, papéis e importação CSV de estudantes',
        href: NAVIGATION.USERS,
        icon: UserCog,
        group: 'Gestão',
        blockedRoles: [UserRole.STUDENT, UserRole.GUARDIAN, UserRole.PROFESSOR],
    },
    {
        title: 'Trilha de Auditoria',
        description:
            'Log visual de alterações em notas, contratos e mensalidades',
        href: NAVIGATION.AUDIT,
        icon: Shield,
        group: 'Gestão',
        blockedRoles: [UserRole.STUDENT, UserRole.GUARDIAN, UserRole.PROFESSOR],
    },
    {
        title: 'Sobre a Instituição',
        description: 'Contato, endereço e informações do colégio',
        href: NAVIGATION.ABOUT,
        icon: Info,
        group: 'Gestão',
    },
    {
        title: 'Painel Administrativo (Django)',
        description: 'Gestão avançada da secretaria e cadastros',
        href: NAVIGATION.ADMIN,
        icon: ShieldCheck,
        group: 'Gestão',
        external: true,
        blockedRoles: [UserRole.STUDENT, UserRole.GUARDIAN, UserRole.PROFESSOR],
    },
]

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
    const router = useRouter()
    const { data: user } = useUser()
    const role = user?.role
    const [searchTerm, setSearchTerm] = useState('')
    const [remoteResults, setRemoteResults] = useState<GlobalSearchResult[]>([])

    useEffect(() => {
        if (!open || searchTerm.trim().length < 2) {
            setRemoteResults([])
            return
        }
        const timer = setTimeout(() => {
            void api
                .get<GlobalSearchResult[]>(
                    `${ROUTES.GLOBAL_SEARCH}?q=${encodeURIComponent(searchTerm.trim())}`,
                )
                .then((res) => {
                    setRemoteResults(Array.isArray(res.data) ? res.data : [])
                })
                .catch(() => {
                    setRemoteResults([])
                })
        }, 200)
        return () => clearTimeout(timer)
    }, [open, searchTerm])

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (
                (event.metaKey || event.ctrlKey) &&
                event.key.toLowerCase() === 'k'
            ) {
                event.preventDefault()
                onOpenChange(!open)
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [open, onOpenChange])

    const visibleItems = PALETTE_ITEMS.filter(
        (item) => !role || !item.blockedRoles?.includes(role),
    )

    const groups = ['Navegação', 'Acadêmico', 'Gestão'] as const

    const handleSelect = (item: PaletteEntry) => {
        onOpenChange(false)
        if (item.external) {
            window.location.href = item.href
        } else {
            router.push(item.href)
        }
    }

    return (
        <CommandDialog
            open={open}
            onOpenChange={onOpenChange}
            title="Busca rápida da Secretaria Escolar"
            description="Pesquise páginas, módulos acadêmicos e atalhos administrativos"
        >
            <CommandInput
                value={searchTerm}
                onValueChange={setSearchTerm}
                placeholder="Buscar estudantes, eventos, páginas, financeiro..."
            />
            <CommandList>
                <CommandEmpty>Nenhum resultado encontrado.</CommandEmpty>
                {remoteResults.length > 0 && (
                    <>
                        <CommandGroup heading="Resultados na Secretaria">
                            {remoteResults.map((res) => (
                                <CommandItem
                                    key={`${res.type}-${res.id}`}
                                    value={`${res.title} ${res.subtitle} ${searchTerm}`}
                                    onSelect={() => {
                                        onOpenChange(false)
                                        router.push(res.href)
                                    }}
                                >
                                    <Search strokeWidth={1.75} />
                                    <div className="flex flex-col">
                                        <span className="font-medium">
                                            {res.title}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            {res.subtitle}
                                        </span>
                                    </div>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                        <CommandSeparator />
                    </>
                )}
                {groups.map((groupName, groupIdx) => {
                    const entries = visibleItems.filter(
                        (item) => item.group === groupName,
                    )
                    if (entries.length === 0) return null
                    return (
                        <div key={groupName}>
                            {groupIdx > 0 && <CommandSeparator />}
                            <CommandGroup heading={groupName}>
                                {entries.map((item) => (
                                    <CommandItem
                                        key={item.href}
                                        value={`${item.title} ${item.description}`}
                                        onSelect={() => handleSelect(item)}
                                    >
                                        <item.icon strokeWidth={1.75} />
                                        <div className="flex flex-col">
                                            <span className="font-medium">
                                                {item.title}
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                                {item.description}
                                            </span>
                                        </div>
                                        {item.shortcut && (
                                            <CommandShortcut>
                                                {item.shortcut}
                                            </CommandShortcut>
                                        )}
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </div>
                    )
                })}
            </CommandList>
        </CommandDialog>
    )
}
