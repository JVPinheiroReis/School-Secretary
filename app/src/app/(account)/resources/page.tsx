'use client'

import type { ColumnDef } from '@tanstack/react-table'
import { CheckCircle2, Clock, Package, Wrench } from 'lucide-react'
import { useMemo } from 'react'
import { FullScreenError } from '@/components/FullScreenError'
import { FullScreenLoading } from '@/components/FullScreenLoading'
import { Header1 } from '@/components/Header1'
import { Paragraph } from '@/components/Paragraph'
import {
    LibraryBooksPanel,
    ResourceLoansPanel,
} from '@/components/resources/LoansAndBooksPanels'
import { KpiCard } from '@/components/school/KpiCard'
import {
    SchoolDataTable,
    SortableColumnHeader,
} from '@/components/school/SchoolDataTable'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useResources } from '@/hooks/useResource'
import {
    type ResourceProps,
    ResourceStatus,
    ResourceType,
} from '@/types/resources'

export default function ResourcesPage() {
    const {
        resources,
        loading: resourcesLoading,
        error: resourcesError,
        refetchResources,
    } = useResources()

    const counts = useMemo(() => {
        return {
            total: resources.length,
            available: resources.filter(
                (r) => r.status === ResourceStatus.AVAILABLE,
            ).length,
            inUse: resources.filter((r) => r.status === ResourceStatus.IN_USE)
                .length,
            maintenance: resources.filter(
                (r) => r.status === ResourceStatus.MAINTENANCE,
            ).length,
        }
    }, [resources])

    const columns = useMemo<ColumnDef<ResourceProps>[]>(
        () => [
            {
                accessorKey: 'name',
                header: ({ column }) => (
                    <SortableColumnHeader
                        label="Recurso"
                        onClick={() =>
                            column.toggleSorting(column.getIsSorted() === 'asc')
                        }
                    />
                ),
                cell: ({ row }) => (
                    <div>
                        <p className="font-medium text-foreground">
                            {row.original.name}
                        </p>
                        {row.original.description && (
                            <p className="max-w-md truncate text-xs text-muted-foreground">
                                {row.original.description}
                            </p>
                        )}
                    </div>
                ),
            },
            {
                accessorKey: 'resource_type',
                header: 'Categoria',
                cell: ({ row }) => (
                    <span className="text-foreground">
                        {getResourceTypeDisplay(row.original.resource_type)}
                    </span>
                ),
            },
            {
                accessorKey: 'status',
                header: 'Situação',
                cell: ({ row }) => (
                    <span
                        className={`font-medium ${getResourceStatusTextClass(row.original.status)}`}
                    >
                        {getResourceStatusDisplay(row.original.status)}
                    </span>
                ),
            },
            {
                accessorKey: 'created_at',
                header: 'Cadastro',
                cell: ({ row }) => (
                    <span className="text-xs text-muted-foreground tabular-nums">
                        {new Date(row.original.created_at).toLocaleDateString(
                            'pt-BR',
                        )}
                    </span>
                ),
            },
        ],
        [],
    )

    if (resourcesLoading) return <FullScreenLoading />
    if (resourcesError)
        return (
            <FullScreenError
                error={
                    resourcesError ||
                    'Erro ao carregar informações de recursos.'
                }
            />
        )

    return (
        <div className="space-y-6">
            <div className="space-y-1 border-b border-border/80 pb-5">
                <Header1
                    text="Recursos"
                    className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl"
                />
                <Paragraph
                    text="Recursos disponíveis na escola"
                    className="text-sm text-muted-foreground"
                />
            </div>

            {resources.length > 0 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <KpiCard
                        label="Total Cadastrado"
                        value={counts.total}
                        icon={Package}
                    />
                    <KpiCard
                        label="Disponíveis"
                        value={counts.available}
                        tone="approved"
                        badge="Liberado"
                        icon={CheckCircle2}
                    />
                    <KpiCard
                        label="Em Uso"
                        value={counts.inUse}
                        tone="info"
                        badge="Alocado"
                        icon={Clock}
                    />
                    <KpiCard
                        label="Manutenção"
                        value={counts.maintenance}
                        tone={counts.maintenance > 0 ? 'recovery' : 'neutral'}
                        icon={Wrench}
                    />
                </div>
            )}

            {resources.length === 0 ? (
                <Card variant="institutional">
                    <CardContent className="py-10 text-center">
                        <p className="text-sm text-muted-foreground">
                            Nenhum recurso encontrado.
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <Tabs defaultValue="categories">
                    <TabsList>
                        <TabsTrigger value="categories">
                            Por Categoria
                        </TabsTrigger>
                        <TabsTrigger value="table">
                            Tabela Analítica
                        </TabsTrigger>
                        <TabsTrigger value="loans">Empréstimos</TabsTrigger>
                        <TabsTrigger value="books">
                            Acervo de Livros
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="categories" className="space-y-5">
                        {Object.values(ResourceType).map((type) => {
                            const resourcesByType = resources.filter(
                                (resource) => resource.resource_type === type,
                            )

                            if (resourcesByType.length === 0) return null

                            const sortedResources = [...resourcesByType].sort(
                                (a, b) => {
                                    const statusPriority = {
                                        [ResourceStatus.AVAILABLE]: 0,
                                        [ResourceStatus.IN_USE]: 1,
                                        [ResourceStatus.MAINTENANCE]: 2,
                                        [ResourceStatus.UNAVAILABLE]: 3,
                                    }

                                    return (
                                        statusPriority[a.status] -
                                        statusPriority[b.status]
                                    )
                                },
                            )

                            return (
                                <Card key={type} variant="institutional">
                                    <CardHeader>
                                        <CardTitle className="font-serif text-lg">
                                            {getResourceTypeDisplay(type)}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                            {sortedResources.map((resource) => (
                                                <div
                                                    key={resource.id}
                                                    className="rounded-md border border-border/80 bg-background/50 p-4 transition-colors hover:border-primary/35 hover:bg-accent/40"
                                                >
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div>
                                                            <h3 className="font-semibold text-foreground">
                                                                {resource.name}
                                                            </h3>
                                                            <p className="mt-1 text-sm text-muted-foreground">
                                                                {
                                                                    resource.description
                                                                }
                                                            </p>
                                                        </div>
                                                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                                                            <Badge
                                                                variant={getResourceStatusVariant(
                                                                    resource.status,
                                                                )}
                                                            >
                                                                {getResourceStatusDisplay(
                                                                    resource.status,
                                                                )}
                                                            </Badge>
                                                            <Badge variant="outline">
                                                                {getResourceTypeDisplay(
                                                                    resource.resource_type,
                                                                )}
                                                            </Badge>
                                                        </div>
                                                    </div>
                                                    <p className="mt-3 text-xs text-muted-foreground tabular-nums">
                                                        Criado em:{' '}
                                                        {new Date(
                                                            resource.created_at,
                                                        ).toLocaleDateString(
                                                            'pt-BR',
                                                        )}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    </CardContent>
                                </Card>
                            )
                        })}
                    </TabsContent>

                    <TabsContent value="table">
                        <Card variant="institutional">
                            <CardHeader>
                                <CardTitle className="text-base">
                                    Inventário Completo de Recursos
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <SchoolDataTable
                                    columns={columns}
                                    data={resources}
                                    searchPlaceholder="Buscar recurso ou descrição..."
                                    filterColumnId="status"
                                    filterLabel="Situação"
                                    filterOptions={[
                                        {
                                            label: 'Disponível',
                                            value: ResourceStatus.AVAILABLE,
                                        },
                                        {
                                            label: 'Em uso',
                                            value: ResourceStatus.IN_USE,
                                        },
                                        {
                                            label: 'Manutenção',
                                            value: ResourceStatus.MAINTENANCE,
                                        },
                                        {
                                            label: 'Indisponível',
                                            value: ResourceStatus.UNAVAILABLE,
                                        },
                                    ]}
                                    exportFilename="recursos-escola"
                                />
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="loans">
                        <ResourceLoansPanel
                            resources={resources}
                            onMutated={() => void refetchResources?.()}
                        />
                    </TabsContent>

                    <TabsContent value="books">
                        <LibraryBooksPanel />
                    </TabsContent>
                </Tabs>
            )}
        </div>
    )
}

function getResourceStatusDisplay(status: ResourceStatus): string {
    switch (status) {
        case ResourceStatus.AVAILABLE:
            return 'Disponível'
        case ResourceStatus.IN_USE:
            return 'Em uso'
        case ResourceStatus.MAINTENANCE:
            return 'Manutenção'
        case ResourceStatus.UNAVAILABLE:
            return 'Indisponível'
        default:
            return status
    }
}

function getResourceStatusVariant(status: ResourceStatus) {
    switch (status) {
        case ResourceStatus.AVAILABLE:
            return 'approved' as const
        case ResourceStatus.IN_USE:
            return 'info' as const
        case ResourceStatus.MAINTENANCE:
            return 'recovery' as const
        case ResourceStatus.UNAVAILABLE:
            return 'failed' as const
        default:
            return 'neutral' as const
    }
}

function getResourceStatusTextClass(status: ResourceStatus): string {
    switch (status) {
        case ResourceStatus.AVAILABLE:
            return 'text-status-approved'
        case ResourceStatus.IN_USE:
            return 'text-status-info'
        case ResourceStatus.MAINTENANCE:
            return 'text-status-recovery'
        case ResourceStatus.UNAVAILABLE:
            return 'text-status-failed'
        default:
            return 'text-muted-foreground'
    }
}

function getResourceTypeDisplay(type: ResourceType): string {
    switch (type) {
        case ResourceType.COMPUTER:
            return 'Computador'
        case ResourceType.BOOK:
            return 'Livro'
        case ResourceType.EQUIPMENT:
            return 'Equipamento'
        case ResourceType.OTHER:
            return 'Outro'
        default:
            return type
    }
}
