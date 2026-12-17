'use client'

import { Printer, ShieldCheck } from 'lucide-react'
import Image from 'next/image'
import type * as React from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { SCHOOL_INFO } from '@/lib/school'
import { cn } from '@/lib/utils'

export interface DocumentMetaItem {
    label: string
    value: string
}

interface OfficialDocumentSheetProps {
    title: string
    subtitle?: string
    documentCode?: string
    metadata: DocumentMetaItem[]
    children: React.ReactNode
    onPrint?: () => void
    extraActions?: React.ReactNode
    className?: string
}

export function OfficialDocumentSheet({
    title,
    subtitle,
    documentCode,
    metadata,
    children,
    onPrint,
    extraActions,
    className,
}: OfficialDocumentSheetProps) {
    const emittedAt = new Date().toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    })

    const handlePrint = () => {
        if (onPrint) {
            onPrint()
            return
        }
        window.print()
    }

    return (
        <Card
            variant="document"
            className={cn('official-document-sheet', className)}
        >
            <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b bg-muted/35 px-5 py-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <ShieldCheck
                        className="size-4 text-primary"
                        strokeWidth={1.75}
                    />
                    <span>Documento oficial da {SCHOOL_INFO.shortName}</span>
                </div>
                <div className="flex items-center gap-2">
                    {extraActions}
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handlePrint}
                    >
                        <Printer className="size-3.5" strokeWidth={1.75} />
                        <span>Imprimir / PDF</span>
                    </Button>
                </div>
            </div>

            <CardContent className="space-y-6 p-6 sm:p-8">
                <div className="flex flex-col gap-4 border-b-2 border-primary/20 pb-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3.5">
                        <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-white p-0.5 shadow-2xs">
                            <Image
                                src={SCHOOL_INFO.logoPath}
                                alt={SCHOOL_INFO.name}
                                width={48}
                                height={48}
                                className="size-full scale-125 object-contain"
                            />
                        </div>
                        <div>
                            <p className="font-serif text-lg font-semibold leading-tight text-foreground">
                                {SCHOOL_INFO.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {SCHOOL_INFO.shortName} · Ano Letivo{' '}
                                {SCHOOL_INFO.academicYear}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                                {SCHOOL_INFO.address}
                            </p>
                        </div>
                    </div>

                    <div className="sm:text-right">
                        <h2 className="font-serif text-xl font-semibold text-primary">
                            {title}
                        </h2>
                        {subtitle && (
                            <p className="text-xs text-muted-foreground">
                                {subtitle}
                            </p>
                        )}
                        <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                            Emissão: {emittedAt}
                        </p>
                    </div>
                </div>

                {metadata.length > 0 && (
                    <dl className="grid grid-cols-1 gap-3 rounded-md border border-border/80 bg-muted/25 p-4 sm:grid-cols-2 lg:grid-cols-3">
                        {metadata.map((item) => (
                            <div key={item.label} className="space-y-0.5">
                                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                    {item.label}
                                </dt>
                                <dd className="text-sm font-medium text-foreground tabular-nums">
                                    {item.value}
                                </dd>
                            </div>
                        ))}
                    </dl>
                )}

                <div>{children}</div>

                <Separator />

                <div className="flex flex-col gap-2 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                    <span>
                        {SCHOOL_INFO.email} · {SCHOOL_INFO.phone}
                    </span>
                    {documentCode && (
                        <span className="font-mono">
                            Autenticação: {documentCode}
                        </span>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}
