'use client'

import { Bell, CalendarDays, Search } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { CommandPalette } from '@/components/school/CommandPalette'
import { ThemeSwitcher } from '@/components/ThemeSwitcher'
import { Badge } from '@/components/ui/badge'
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { NAVIGATION } from '@/config'
import { getRouteMeta, SCHOOL_INFO } from '@/lib/school'

export default function SiteHeader() {
    const pathname = usePathname() || NAVIGATION.DASHBOARD
    const [paletteOpen, setPaletteOpen] = useState(false)
    const routeMeta = getRouteMeta(pathname)

    return (
        <>
            <header
                data-slot="site-header"
                className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-card/95 px-3 backdrop-blur-xs sm:px-5"
            >
                <div className="flex min-w-0 items-center gap-2">
                    <SidebarTrigger />
                    <Separator
                        orientation="vertical"
                        className="mx-1 data-[orientation=vertical]:h-4"
                    />
                    <Breadcrumb className="min-w-0">
                        <BreadcrumbList className="flex-nowrap">
                            <BreadcrumbItem className="hidden md:inline-flex">
                                <BreadcrumbLink asChild>
                                    <Link href={NAVIGATION.DASHBOARD}>
                                        {SCHOOL_INFO.shortName}
                                    </Link>
                                </BreadcrumbLink>
                            </BreadcrumbItem>
                            {routeMeta && (
                                <>
                                    <BreadcrumbSeparator className="hidden md:inline-flex" />
                                    <BreadcrumbItem className="min-w-0">
                                        <BreadcrumbPage className="truncate font-medium">
                                            {routeMeta.title}
                                        </BreadcrumbPage>
                                    </BreadcrumbItem>
                                </>
                            )}
                            {!routeMeta && (
                                <BreadcrumbItem className="md:hidden">
                                    <BreadcrumbPage className="font-medium">
                                        {SCHOOL_INFO.shortName}
                                    </BreadcrumbPage>
                                </BreadcrumbItem>
                            )}
                        </BreadcrumbList>
                    </Breadcrumb>
                </div>

                <div className="flex items-center gap-2">
                    <Badge
                        variant="institutional"
                        className="hidden gap-1.5 lg:inline-flex"
                    >
                        <CalendarDays className="size-3" strokeWidth={1.75} />
                        <span>
                            Ano Letivo {SCHOOL_INFO.academicYear} ·{' '}
                            {SCHOOL_INFO.currentTerm}
                        </span>
                    </Badge>

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setPaletteOpen(true)}
                        className="h-8 gap-2 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                        aria-label="Abrir busca rápida"
                    >
                        <Search className="size-3.5" strokeWidth={1.75} />
                        <span className="hidden sm:inline">Buscar...</span>
                        <kbd className="pointer-events-none hidden rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-block">
                            ⌘K
                        </kbd>
                    </Button>

                    <Button
                        asChild
                        variant="ghost"
                        size="icon"
                        className="size-8 text-muted-foreground hover:text-foreground"
                    >
                        <Link
                            href={NAVIGATION.INBOX}
                            aria-label="Notificações"
                            title="Notificações"
                        >
                            <Bell className="size-4" strokeWidth={1.75} />
                        </Link>
                    </Button>

                    <ThemeSwitcher />
                </div>
            </header>

            <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
        </>
    )
}
