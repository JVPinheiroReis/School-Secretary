import type { ReactNode } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { getRoleLabel } from '@/lib/school'
import { cn } from '@/lib/utils'
import type { UserRole } from '@/types/user'
import { UserImage } from './UserImage'

interface UserInfoCardLayoutProps {
    title: string
    name: string
    email?: string
    role?: UserRole | string
    isActive?: boolean
    photoUrl?: string
    metaLabel?: string
    metaValue?: string
    children: ReactNode
    className?: string
}

export function UserInfoCardLayout({
    title,
    name,
    email,
    role,
    isActive = true,
    photoUrl,
    metaLabel,
    metaValue,
    children,
    className = '',
}: UserInfoCardLayoutProps) {
    const roleLabel = getRoleLabel(role)

    return (
        <Card
            variant="default"
            className={cn('w-full gap-0 overflow-hidden py-0', className)}
        >
            <div className="flex flex-col gap-4 border-b border-border/80 bg-muted/25 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-4">
                    <UserImage photoUrl={photoUrl} fullName={name} />
                    <div className="min-w-0 space-y-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            {title}
                        </p>
                        <h2 className="truncate font-serif text-xl font-semibold leading-tight text-foreground">
                            {name}
                        </h2>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                            {email && <span className="truncate">{email}</span>}
                            {email && (
                                <span
                                    aria-hidden="true"
                                    className="text-border"
                                >
                                    •
                                </span>
                            )}
                            <span className="font-medium text-foreground">
                                {roleLabel}
                            </span>
                            <span aria-hidden="true" className="text-border">
                                •
                            </span>
                            <span
                                className={cn(
                                    'inline-flex items-center gap-1.5 font-medium',
                                    isActive
                                        ? 'text-status-approved'
                                        : 'text-status-failed',
                                )}
                            >
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        'size-1.5 rounded-full',
                                        isActive
                                            ? 'bg-status-approved'
                                            : 'bg-status-failed',
                                    )}
                                />
                                {isActive ? 'Conta ativa' : 'Conta inativa'}
                            </span>
                        </div>
                    </div>
                </div>

                {metaLabel && metaValue && (
                    <div className="shrink-0 sm:text-right">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                            {metaLabel}
                        </p>
                        <p className="mt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                            {metaValue}
                        </p>
                    </div>
                )}
            </div>

            <CardContent className="space-y-6 px-6 py-6">
                {children}
            </CardContent>
        </Card>
    )
}
