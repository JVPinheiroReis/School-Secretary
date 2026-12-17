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
    LogOut,
    type LucideIcon,
    MessageSquare,
    Package,
    Shield,
    ShieldCheck,
    User,
    UserCog,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type * as React from 'react'
import { NavMain } from '@/components/NavMain'
import { NavSecondary } from '@/components/NavSecondary'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarRail,
    SidebarSeparator,
} from '@/components/ui/sidebar'
import { NAVIGATION } from '@/config'
import { useUser } from '@/hooks/useUser'
import { getRoleLabel, getUserInitials, SCHOOL_INFO } from '@/lib/school'
import { logout } from '@/services/auth'
import { UserRole } from '@/types/user'

type NavItem = {
    title: string
    url: string
    icon: LucideIcon
    blockedRoles?: UserRole[]
}

type NavSecondaryChildItem = {
    title: string
    url: string
    icon?: LucideIcon
    external?: boolean
    blockedRoles?: UserRole[]
}

type NavSecondaryItem = {
    title: string
    url: string
    items: NavSecondaryChildItem[]
    blockedRoles?: UserRole[]
}

const data = {
    navMain: [
        {
            title: 'Início',
            url: NAVIGATION.DASHBOARD,
            icon: Home,
        },
        {
            title: 'Perfil',
            url: NAVIGATION.PROFILE,
            icon: User,
        },
        {
            title: 'Notificações',
            url: NAVIGATION.INBOX,
            icon: Inbox,
        },
    ],
    navSecondary: [
        {
            title: 'Acadêmico',
            url: '#',
            items: [
                {
                    title: 'Atividades',
                    url: NAVIGATION.AGENDA,
                    icon: ClipboardList,
                },
                {
                    title: 'Eventos',
                    url: NAVIGATION.EVENTS,
                    icon: Calendar,
                },
                {
                    title: 'Aulas',
                    url: NAVIGATION.LESSONS,
                    icon: Clock,
                    blockedRoles: [UserRole.STAFF],
                },
                {
                    title: 'Histórico Escolar',
                    url: NAVIGATION.ACADEMIC_RECORD,
                    icon: GraduationCap,
                },
            ],
        },
        {
            title: 'Professor',
            url: '#',
            blockedRoles: [UserRole.STUDENT, UserRole.GUARDIAN],
            items: [
                {
                    title: 'Diário de Classe',
                    url: NAVIGATION.DIARY,
                    icon: ClipboardEdit,
                },
                {
                    title: 'Desempenho e Alertas',
                    url: NAVIGATION.PERFORMANCE,
                    icon: BarChart3,
                },
                {
                    title: 'Planejamento Semanal',
                    url: NAVIGATION.WEEK_PLANNING,
                    icon: BookOpen,
                },
            ],
        },
        {
            title: 'Escola',
            url: '#',
            items: [
                {
                    title: 'Sobre',
                    url: NAVIGATION.ABOUT,
                    icon: Info,
                },
                {
                    title: 'Recursos',
                    url: NAVIGATION.RESOURCES,
                    icon: Package,
                    blockedRoles: [UserRole.GUARDIAN],
                },
                {
                    title: 'Salas e Laboratórios',
                    url: NAVIGATION.ROOMS,
                    icon: Building2,
                    blockedRoles: [UserRole.STUDENT, UserRole.GUARDIAN],
                },
                {
                    title: 'Financeiro',
                    url: NAVIGATION.FINANCE,
                    icon: CreditCard,
                    blockedRoles: [UserRole.PROFESSOR],
                },
                {
                    title: 'Matrículas e Contratos',
                    url: NAVIGATION.ENROLLMENTS,
                    icon: FileCheck2,
                    blockedRoles: [UserRole.PROFESSOR],
                },
                {
                    title: 'Reuniões de Pais',
                    url: NAVIGATION.MEETINGS,
                    icon: CalendarCheck,
                    blockedRoles: [UserRole.STUDENT],
                },
                {
                    title: 'Chamados',
                    url: NAVIGATION.TICKETS,
                    icon: MessageSquare,
                },
                {
                    title: 'Usuários',
                    url: NAVIGATION.USERS,
                    icon: UserCog,
                    blockedRoles: [
                        UserRole.STUDENT,
                        UserRole.GUARDIAN,
                        UserRole.PROFESSOR,
                    ],
                },
                {
                    title: 'Auditoria',
                    url: NAVIGATION.AUDIT,
                    icon: Shield,
                    blockedRoles: [
                        UserRole.STUDENT,
                        UserRole.GUARDIAN,
                        UserRole.PROFESSOR,
                    ],
                },
                {
                    title: 'Painel administrativo',
                    url: NAVIGATION.ADMIN,
                    icon: ShieldCheck,
                    external: true,
                    blockedRoles: [
                        UserRole.STUDENT,
                        UserRole.GUARDIAN,
                        UserRole.PROFESSOR,
                    ],
                },
            ],
        },
    ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const router = useRouter()
    const { data: user, loading } = useUser()

    async function handleLogout() {
        await logout()
        router.push('/')
    }

    if (loading) {
        return null
    }

    const userRole = user?.role
    const displayName =
        user?.profile_details?.full_name || user?.name || 'Usuário'
    const roleLabel = getRoleLabel(userRole)
    const initials = getUserInitials(displayName)

    const filterNavMainItems = (items: NavItem[]): NavItem[] => {
        if (!userRole) return []
        return items.filter((item) => !item.blockedRoles?.includes(userRole))
    }

    const filterNavSecondaryChildItems = (
        items: NavSecondaryChildItem[],
    ): NavSecondaryChildItem[] => {
        if (!userRole) return []
        return items.filter((item) => !item.blockedRoles?.includes(userRole))
    }

    const filterNavSecondaryItems = (
        items: NavSecondaryItem[],
    ): NavSecondaryItem[] => {
        if (!userRole) return []
        return items
            .map((item) => ({
                ...item,
                items: filterNavSecondaryChildItems(item.items),
            }))
            .filter(
                (item) =>
                    !item.blockedRoles?.includes(userRole) &&
                    item.items.length > 0,
            )
    }

    const filteredNavMain = filterNavMainItems(data.navMain)
    const filteredNavSecondary = filterNavSecondaryItems(data.navSecondary)

    return (
        <Sidebar {...props}>
            <SidebarHeader className="border-b border-sidebar-border px-3 py-3.5">
                <Link
                    href={NAVIGATION.DASHBOARD}
                    className="flex items-center gap-3 rounded-md p-1 transition-colors hover:bg-sidebar-accent/60"
                >
                    <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-white p-0.5 shadow-xs">
                        <Image
                            src={SCHOOL_INFO.logoPath}
                            alt={SCHOOL_INFO.name}
                            width={36}
                            height={36}
                            className="size-full scale-125 object-contain"
                        />
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate font-serif text-sm font-semibold leading-tight text-sidebar-foreground">
                            {SCHOOL_INFO.name}
                        </p>
                        <p className="truncate text-[11px] text-sidebar-foreground/70">
                            {SCHOOL_INFO.shortName}
                        </p>
                    </div>
                </Link>
                <div className="mt-2 flex items-center justify-between rounded-sm border border-sidebar-border/80 bg-sidebar-accent/45 px-2.5 py-1 text-[11px] text-sidebar-foreground/85">
                    <span className="font-medium">
                        Ano {SCHOOL_INFO.academicYear}
                    </span>
                    <span className="font-mono text-[10px] text-sidebar-primary">
                        {SCHOOL_INFO.currentTerm}
                    </span>
                </div>
            </SidebarHeader>

            <SidebarContent className="py-2">
                <NavMain items={filteredNavMain} />
                <NavSecondary items={filteredNavSecondary} />
            </SidebarContent>

            <SidebarRail />

            <SidebarSeparator className="mx-0" />
            <SidebarFooter className="p-3">
                <div className="flex items-center gap-2.5 rounded-md bg-sidebar-accent/40 p-2">
                    <Avatar className="size-8 border-sidebar-border bg-sidebar-primary/20">
                        <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground text-xs font-semibold">
                            {initials}
                        </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-sidebar-foreground">
                            {displayName}
                        </p>
                        <p className="truncate text-[11px] text-sidebar-foreground/70">
                            {roleLabel}
                        </p>
                    </div>
                    <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => void handleLogout()}
                        className="h-7 shrink-0 px-2 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                        aria-label="Sair"
                        title="Sair da conta"
                    >
                        <LogOut className="size-3.5" strokeWidth={1.75} />
                        <span className="sr-only sm:not-sr-only">Sair</span>
                    </Button>
                </div>
            </SidebarFooter>
        </Sidebar>
    )
}
