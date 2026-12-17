import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface UserDetailSectionProps {
    title: string
    children: ReactNode
    className?: string
}

export function UserDetailSection({
    title,
    children,
    className = '',
}: UserDetailSectionProps) {
    return (
        <div className={cn('mt-5 border-t border-border/80 pt-4', className)}>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {title}
            </h3>
            {children}
        </div>
    )
}
