import { cn } from '@/lib/utils'

export function Header1({
    text,
    className,
}: {
    text: string
    className?: string
}) {
    return (
        <h1
            className={cn(
                'scroll-m-20 text-4xl font-bold tracking-tight text-balance',
                className,
            )}
        >
            {text}
        </h1>
    )
}
