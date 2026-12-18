import { NAVIGATION } from '@/config'
import { UserRole } from '@/types/user'

export const SCHOOL_INFO = {
    name: 'Colégio Exemplo',
    shortName: 'Secretaria Escolar',
    motto: 'Tradição acadêmica, rigor pedagógico e gestão transparente.',
    academicYear: '2026',
    currentTerm: '4º Bimestre',
    address: 'Rua das Escolas, 123 — Centro, Cidade Exemplo/EE',
    email: 'secretaria@colegioexemplo.edu.br',
    phone: '(00) 4002-8922',
    serviceHours: 'Seg a Sex · 07h30 às 17h30',
    logoPath: '/logo-4.png',
    logoDarkPath: '/logo-7.png',
} as const

export const ROLE_LABELS: Record<UserRole, string> = {
    [UserRole.STUDENT]: 'Estudante',
    [UserRole.GUARDIAN]: 'Responsável',
    [UserRole.PROFESSOR]: 'Professor(a)',
    [UserRole.STAFF]: 'Secretaria',
    [UserRole.SUPERUSER]: 'Direção',
}

export function getRoleLabel(role?: UserRole | string): string {
    if (!role) return 'Usuário'
    return ROLE_LABELS[role as UserRole] ?? role
}

export function getUserInitials(name?: string | null): string {
    if (!name) return 'US'
    const parts = name.trim().split(/\s+/).filter(Boolean)
    if (parts.length === 0) return 'US'
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export interface RouteMeta {
    title: string
    section: string
    description: string
    href: string
    blockedRoles?: UserRole[]
}

export const ROUTE_CATALOG: Record<string, RouteMeta> = {
    [NAVIGATION.DASHBOARD]: {
        title: 'Início',
        section: 'Painel',
        description: 'Visão geral acadêmica, indicadores e atalhos do perfil',
        href: NAVIGATION.DASHBOARD,
    },
    [NAVIGATION.PROFILE]: {
        title: 'Meu Perfil',
        section: 'Conta',
        description: 'Dados cadastrais, vínculos escolares e documentos',
        href: NAVIGATION.PROFILE,
    },
    [NAVIGATION.USERS]: {
        title: 'Gestão de Usuários',
        section: 'Administração',
        description: 'Cadastro, papéis e controle de contas do portal',
        href: NAVIGATION.USERS,
        blockedRoles: [UserRole.STUDENT, UserRole.GUARDIAN, UserRole.PROFESSOR],
    },
    [NAVIGATION.INBOX]: {
        title: 'Notificações',
        section: 'Comunicação',
        description:
            'Avisos oficiais, alertas de notas, frequência e secretaria',
        href: NAVIGATION.INBOX,
    },
    [NAVIGATION.AGENDA]: {
        title: 'Atividades e Agenda',
        section: 'Acadêmico',
        description: 'Provas, trabalhos e compromissos pedagógicos',
        href: NAVIGATION.AGENDA,
    },
    [NAVIGATION.EVENTS]: {
        title: 'Eventos e Calendário',
        section: 'Acadêmico',
        description: 'Calendário acadêmico e eventos institucionais da escola',
        href: NAVIGATION.EVENTS,
    },
    [NAVIGATION.LESSONS]: {
        title: 'Grade de Aulas',
        section: 'Acadêmico',
        description: 'Quadro semanal de horários por turma',
        href: NAVIGATION.LESSONS,
        blockedRoles: [UserRole.STAFF],
    },
    [NAVIGATION.ACADEMIC_RECORD]: {
        title: 'Histórico Acadêmico',
        section: 'Acadêmico',
        description:
            'Boletim consolidado, frequência, advertências, suspensões e PDFs oficiais',
        href: NAVIGATION.ACADEMIC_RECORD,
    },
    [NAVIGATION.DIARY]: {
        title: 'Diário de Classe',
        section: 'Docência',
        description: 'Lançamento de notas bimestrais e registro de chamada',
        href: NAVIGATION.DIARY,
        blockedRoles: [UserRole.STUDENT, UserRole.GUARDIAN],
    },
    [NAVIGATION.PERFORMANCE]: {
        title: 'Desempenho e Alertas',
        section: 'Docência',
        description:
            'Indicadores por turma, impacto da frequência nas notas e alertas pedagógicos',
        href: NAVIGATION.PERFORMANCE,
        blockedRoles: [UserRole.STUDENT, UserRole.GUARDIAN],
    },
    [NAVIGATION.WEEK_PLANNING]: {
        title: 'Planejamento Semanal',
        section: 'Docência',
        description: 'Registro de conteúdos, objetivos e recursos das aulas',
        href: NAVIGATION.WEEK_PLANNING,
        blockedRoles: [UserRole.STUDENT, UserRole.GUARDIAN],
    },
    [NAVIGATION.RESOURCES]: {
        title: 'Recursos e Acervo',
        section: 'Institucional',
        description: 'Patrimônio, empréstimos e acervo de livros da escola',
        href: NAVIGATION.RESOURCES,
        blockedRoles: [UserRole.GUARDIAN],
    },
    [NAVIGATION.ROOMS]: {
        title: 'Salas e Laboratórios',
        section: 'Institucional',
        description:
            'Catálogo de espaços físicos e reservas com detecção de conflitos',
        href: NAVIGATION.ROOMS,
        blockedRoles: [UserRole.STUDENT, UserRole.GUARDIAN],
    },
    [NAVIGATION.FINANCE]: {
        title: 'Financeiro',
        section: 'Secretaria',
        description:
            'Controle de mensalidades, pagamentos Pix/Boleto, recibos e relatório financeiro em PDF',
        href: NAVIGATION.FINANCE,
        blockedRoles: [UserRole.PROFESSOR],
    },
    [NAVIGATION.ENROLLMENTS]: {
        title: 'Matrículas e Contratos',
        section: 'Secretaria',
        description:
            'Matrícula e rematrícula online com envio de documentos e contratos educacionais em PDF',
        href: NAVIGATION.ENROLLMENTS,
        blockedRoles: [UserRole.PROFESSOR],
    },
    [NAVIGATION.MEETINGS]: {
        title: 'Reuniões de Pais',
        section: 'Comunicação',
        description:
            'Agendamento de atendimento individual com professores e coordenação',
        href: NAVIGATION.MEETINGS,
        blockedRoles: [UserRole.STUDENT],
    },
    [NAVIGATION.TICKETS]: {
        title: 'Chamados à Secretaria',
        section: 'Comunicação',
        description:
            'Protocolo interno para solicitações de documentos e dúvidas',
        href: NAVIGATION.TICKETS,
    },
    [NAVIGATION.AUDIT]: {
        title: 'Trilha de Auditoria',
        section: 'Administração',
        description:
            'Histórico de criação, alteração e exclusão de notas, contratos e mensalidades',
        href: NAVIGATION.AUDIT,
        blockedRoles: [UserRole.STUDENT, UserRole.GUARDIAN, UserRole.PROFESSOR],
    },
    [NAVIGATION.ABOUT]: {
        title: 'Sobre a Instituição',
        section: 'Institucional',
        description:
            'Informações institucionais, missão e canais de atendimento',
        href: NAVIGATION.ABOUT,
    },
}

export function getRouteMeta(pathname: string): RouteMeta | undefined {
    if (ROUTE_CATALOG[pathname]) return ROUTE_CATALOG[pathname]
    const match = Object.keys(ROUTE_CATALOG).find(
        (key) => key !== '/' && pathname.startsWith(key),
    )
    return match ? ROUTE_CATALOG[match] : undefined
}
