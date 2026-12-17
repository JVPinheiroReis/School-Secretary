'use client'

import { ArrowUpRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { DashboardLink } from '@/types/dashboardLink'

interface ButtonGridCardProps {
    header: string
    description?: string
    data: DashboardLink[]
    handleClick: (item: DashboardLink) => void
    embedded?: boolean
    className?: string
}

export function ButtonGridCard({
    header,
    description,
    data,
    handleClick,
    embedded = false,
    className,
}: ButtonGridCardProps) {
    const grid = (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {data.map((item) => (
                <li key={`${item.title}-${item.url}`}>
                    <Button
                        type="button"
                        variant="outline"
                        className="group h-auto w-full justify-between px-3.5 py-2.5 text-left font-medium text-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
                        onClick={() => handleClick(item)}
                    >
                        <span className="leading-snug whitespace-normal">
                            {item.title}
                        </span>
                        <ArrowUpRight
                            className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                            strokeWidth={1.75}
                        />
                    </Button>
                </li>
            ))}
        </ul>
    )

    if (embedded) {
        return (
            <div className={cn('space-y-3', className)}>
                <div className="space-y-0.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {header}
                    </h3>
                    {description && (
                        <p className="text-xs text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
                {grid}
            </div>
        )
    }

    return (
        <Card variant="institutional" className={cn('w-full', className)}>
            <CardHeader>
                <CardTitle className="text-base">{header}</CardTitle>
                {description && (
                    <CardDescription>{description}</CardDescription>
                )}
            </CardHeader>
            <CardContent>{grid}</CardContent>
        </Card>
    )
}
