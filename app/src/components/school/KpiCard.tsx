import type { LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

export type KpiTone = 'neutral' | 'approved' | 'recovery' | 'failed' | 'info'

interface KpiCardProps {
    label: string
    value: string | number
    hint?: string
    badge?: string
    tone?: KpiTone
    icon?: LucideIcon
    progress?: number
    className?: string
}

const progressToneMap: Record<KpiTone, string> = {
    neutral: 'bg-primary',
    approved: 'bg-status-approved',
    recovery: 'bg-status-recovery',
    failed: 'bg-status-failed',
    info: 'bg-status-info',
}

export function KpiCard({
    label,
    value,
    hint,
    badge,
    tone = 'neutral',
    icon: Icon,
    progress,
    className,
}: KpiCardProps) {
    return (
        <Card variant="kpi" className={cn('justify-between', className)}>
            <CardContent className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {label}
                    </span>
                    {Icon && (
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border/70 bg-muted/50 text-primary">
                            <Icon className="size-4" strokeWidth={1.75} />
                        </div>
                    )}
                </div>

                <div className="flex items-baseline justify-between gap-2">
                    <span className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                        {value}
                    </span>
                    {badge && <Badge variant={tone}>{badge}</Badge>}
                </div>

                {typeof progress === 'number' && (
                    <Progress
                        value={Math.min(100, Math.max(0, progress))}
                        className="h-1.5"
                        indicatorClassName={progressToneMap[tone]}
                    />
                )}

                {hint && (
                    <p className="text-xs text-muted-foreground leading-relaxed">
                        {hint}
                    </p>
                )}
            </CardContent>
        </Card>
    )
}
