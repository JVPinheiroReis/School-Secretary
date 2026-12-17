import type { ReactNode } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface RolePanelCardLayoutProps {
    title: string
    children: ReactNode
    className?: string
}

export function RolePanelCardLayout({
    title,
    children,
    className = '',
}: RolePanelCardLayoutProps) {
    return (
        <Card variant="institutional" className={cn('w-full', className)}>
            <CardHeader>
                <CardTitle className="font-serif text-lg">{title}</CardTitle>
            </CardHeader>
            <CardContent>{children}</CardContent>
        </Card>
    )
}
