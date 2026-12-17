import { cn } from '@/lib/utils'

export function Paragraph({
    text,
    className,
}: {
    text: string
    className?: string
}) {
    return (
        <p className={cn('leading-7 [&:not(:first-child)]:mt-6', className)}>
            {text}
        </p>
    )
}
