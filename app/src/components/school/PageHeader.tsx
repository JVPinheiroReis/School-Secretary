import type * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface PageHeaderProps {
    title: string
    description?: string
    eyebrow?: string
    badge?: string
    actions?: React.ReactNode
    className?: string
    serif?: boolean
}

export function PageHeader({
    title,
    description,
    eyebrow,
    badge,
    actions,
    className,
    serif = true,
}: PageHeaderProps) {
    return (
        <div
            className={cn(
                'flex flex-col gap-3 border-b border-border/80 pb-5 sm:flex-row sm:items-end sm:justify-between',
                className,
            )}
        >
            <div className="space-y-1">
                {(eyebrow || badge) && (
                    <div className="flex flex-wrap items-center gap-2">
                        {eyebrow && (
                            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                {eyebrow}
                            </span>
                        )}
                        {badge && (
                            <Badge variant="institutional">{badge}</Badge>
                        )}
                    </div>
                )}
                <h1
                    className={cn(
                        'text-2xl font-semibold tracking-tight text-foreground sm:text-3xl',
                        serif && 'font-serif',
                    )}
                >
                    {title}
                </h1>
                {description && (
                    <p className="max-w-2xl text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            {actions && (
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {actions}
                </div>
            )}
        </div>
    )
}
