'use client'

import { Mail, Shield, UserCheck } from 'lucide-react'
import type React from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useUser } from '@/contexts/UserContext'
import { getRoleLabel, getUserInitials } from '@/lib/school'

const UserProfile: React.FC = () => {
    const { user, loading, error } = useUser()

    if (loading) {
        return (
            <Card variant="institutional" className="mx-auto w-full max-w-2xl">
                <CardHeader>
                    <div className="flex items-center space-x-4">
                        <Skeleton className="size-14 rounded-full" />
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-40" />
                            <Skeleton className="h-3.5 w-24" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-3">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-2/3" />
                </CardContent>
            </Card>
        )
    }

    if (error) {
        return (
            <Card variant="institutional" className="mx-auto w-full max-w-2xl">
                <CardHeader>
                    <CardTitle className="text-destructive">
                        Erro ao carregar perfil
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">{error}</p>
                </CardContent>
            </Card>
        )
    }

    if (!user) {
        return (
            <Card variant="institutional" className="mx-auto w-full max-w-2xl">
                <CardHeader>
                    <CardTitle>Dados indisponíveis</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">
                        As informações do usuário não estão disponíveis no
                        momento.
                    </p>
                </CardContent>
            </Card>
        )
    }

    const displayName = user.profile_details?.full_name || user.name
    const roleLabel = getRoleLabel(user.role)
    const initials = getUserInitials(displayName)

    return (
        <Card variant="institutional" className="w-full">
            <CardHeader>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-4">
                        <Avatar className="size-14 border-primary/20">
                            <AvatarFallback className="bg-primary text-base font-semibold text-primary-foreground">
                                {initials}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <CardTitle className="font-serif text-xl">
                                {displayName}
                            </CardTitle>
                            <CardDescription className="mt-1 flex flex-wrap items-center gap-2">
                                <Badge variant="institutional">
                                    {roleLabel}
                                </Badge>
                                <Badge
                                    variant={
                                        user.is_active ? 'approved' : 'failed'
                                    }
                                >
                                    {user.is_active ? 'Ativo' : 'Inativo'}
                                </Badge>
                            </CardDescription>
                        </div>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-md border border-border/70 bg-muted/25 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <Mail className="size-3.5 text-primary" />
                        <span>E-mail institucional</span>
                    </div>
                    <p className="mt-1.5 break-all text-sm font-medium text-foreground">
                        {user.email}
                    </p>
                </div>

                <div className="rounded-md border border-border/70 bg-muted/25 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <Shield className="size-3.5 text-primary" />
                        <span>Vínculo</span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-foreground">
                        {roleLabel}
                    </p>
                </div>

                <div className="rounded-md border border-border/70 bg-muted/25 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <UserCheck className="size-3.5 text-primary" />
                        <span>Situação cadastral</span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-foreground">
                        {user.is_active ? 'Cadastro ativo' : 'Cadastro inativo'}
                    </p>
                </div>
            </CardContent>
        </Card>
    )
}

export default UserProfile
