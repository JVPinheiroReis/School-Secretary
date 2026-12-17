import { cn } from '@/lib/utils'

interface UserDetailItemProps {
    label: string
    value?: string | number | null
    mono?: boolean
    tone?: 'default' | 'approved' | 'failed'
    className?: string
}

const toneClasses: Record<NonNullable<UserDetailItemProps['tone']>, string> = {
    default: 'text-foreground',
    approved: 'text-status-approved',
    failed: 'text-status-failed',
}

export function UserDetailItem({
    label,
    value,
    mono = false,
    tone = 'default',
    className = '',
}: UserDetailItemProps) {
    const hasValue =
        value !== undefined && value !== null && String(value).trim() !== ''

    return (
        <div className={cn('min-w-0 space-y-1', className)}>
            <dt className="text-xs font-medium text-muted-foreground">
                {label}
            </dt>
            <dd
                className={cn(
                    'text-sm font-medium break-words tabular-nums',
                    hasValue ? toneClasses[tone] : 'text-muted-foreground/70',
                    mono && 'font-mono text-[13px]',
                )}
            >
                {hasValue ? value : '—'}
            </dd>
        </div>
    )
}
