'use client'

import type { LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar'

export function NavSecondary({
    items,
}: {
    items: {
        title: string
        url: string
        items: {
            title: string
            url: string
            icon?: LucideIcon
            external?: boolean
        }[]
    }[]
}) {
    const pathname = usePathname()

    return (
        <div className="space-y-1">
            {items.map((group) => (
                <SidebarGroup key={group.title}>
                    <SidebarGroupLabel className="text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/60">
                        {group.title}
                    </SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            {group.items.map((subItem) => {
                                const isActive =
                                    !subItem.external &&
                                    (pathname === subItem.url ||
                                        (subItem.url !== '/' &&
                                            pathname?.startsWith(
                                                `${subItem.url}/`,
                                            )))
                                const Icon = subItem.icon
                                return (
                                    <SidebarMenuItem key={subItem.title}>
                                        <SidebarMenuButton
                                            asChild
                                            isActive={isActive}
                                            tooltip={subItem.title}
                                        >
                                            {subItem.external ? (
                                                <a href={subItem.url}>
                                                    {Icon && (
                                                        <Icon
                                                            strokeWidth={1.75}
                                                        />
                                                    )}
                                                    <span>{subItem.title}</span>
                                                </a>
                                            ) : (
                                                <Link href={subItem.url}>
                                                    {Icon && (
                                                        <Icon
                                                            strokeWidth={1.75}
                                                        />
                                                    )}
                                                    <span>{subItem.title}</span>
                                                </Link>
                                            )}
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                )
                            })}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            ))}
        </div>
    )
}
