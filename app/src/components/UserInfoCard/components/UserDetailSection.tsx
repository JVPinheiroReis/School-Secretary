import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface UserDetailSectionProps {
    title: string
    description?: string
    children: ReactNode
    first?: boolean
    className?: string
}

export function UserDetailSection({
    title,
    description,
    children,
    first = false,
    className = '',
}: UserDetailSectionProps) {
    return (
        <section
            className={cn(
                !first && 'border-t border-border/70 pt-6',
                'space-y-4',
                className,
            )}
        >
            <div className="space-y-0.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {title}
                </h3>
                {description && (
                    <p className="text-xs text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            {children}
        </section>
    )
}
