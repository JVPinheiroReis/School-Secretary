import { cn } from '@/lib/utils'

interface UserDetailItemProps {
    label: string
    value?: string | number | null
    className?: string
}

export function UserDetailItem({
    label,
    value,
    className = '',
}: UserDetailItemProps) {
    return (
        <li
            className={cn(
                'flex flex-col gap-0.5 rounded-md border border-border/60 bg-muted/25 px-3 py-2 text-sm sm:flex-row sm:items-baseline sm:justify-between sm:gap-4',
                className,
            )}
        >
            <strong className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {label}:
            </strong>{' '}
            <span className="font-medium text-foreground tabular-nums">
                {value || 'Não informado'}
            </span>
        </li>
    )
}
