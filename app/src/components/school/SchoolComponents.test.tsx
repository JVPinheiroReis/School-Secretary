import type { ColumnDef } from '@tanstack/react-table'
import { fireEvent, render, screen } from '@testing-library/react'
import { BookOpen } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import { KpiCard } from './KpiCard'
import { OfficialDocumentSheet } from './OfficialDocumentSheet'
import { PageHeader } from './PageHeader'
import { SchoolDataTable, SortableColumnHeader } from './SchoolDataTable'

interface SampleRow {
    id: number
    name: string
    subject: string
}

const sampleColumns: ColumnDef<SampleRow>[] = [
    {
        accessorKey: 'name',
        header: ({ column }) => (
            <SortableColumnHeader
                label="Atividade"
                onClick={() =>
                    column.toggleSorting(column.getIsSorted() === 'asc')
                }
            />
        ),
    },
    {
        accessorKey: 'subject',
        header: 'Disciplina',
    },
]

const sampleRows: SampleRow[] = [
    { id: 1, name: 'Prova de Álgebra', subject: 'Matemática' },
    { id: 2, name: 'Seminário de História', subject: 'História' },
    { id: 3, name: 'Relatório de Física', subject: 'Física' },
]

describe('School Domain Components', () => {
    it('PageHeader deve renderizar eyebrow, badge, título e descrição', () => {
        render(
            <PageHeader
                eyebrow="Acadêmico"
                badge="2026"
                title="Boletim Escolar"
                description="Resumo das disciplinas."
            />,
        )

        expect(screen.getByText('Acadêmico')).toBeInTheDocument()
        expect(screen.getByText('2026')).toBeInTheDocument()
        expect(
            screen.getByRole('heading', { name: 'Boletim Escolar' }),
        ).toBeInTheDocument()
        expect(screen.getByText('Resumo das disciplinas.')).toBeInTheDocument()
    })

    it('KpiCard deve exibir valor tabular, rótulo, badge e progresso', () => {
        render(
            <KpiCard
                label="Frequência Média"
                value="94%"
                badge="Regular"
                tone="approved"
                icon={BookOpen}
                progress={94}
                hint="Acima do mínimo legal de 75%."
            />,
        )

        expect(screen.getByText('Frequência Média')).toBeInTheDocument()
        expect(screen.getByText('94%')).toBeInTheDocument()
        expect(screen.getByText('Regular')).toBeInTheDocument()
        expect(
            screen.getByText('Acima do mínimo legal de 75%.'),
        ).toBeInTheDocument()
    })

    it('SchoolDataTable deve filtrar registros pela busca global e alternar densidade', () => {
        render(
            <SchoolDataTable
                columns={sampleColumns}
                data={sampleRows}
                searchPlaceholder="Buscar atividade..."
            />,
        )

        expect(screen.getByText('3 registros encontrados')).toBeInTheDocument()

        const searchInput = screen.getByPlaceholderText('Buscar atividade...')
        fireEvent.change(searchInput, { target: { value: 'Álgebra' } })

        expect(screen.getByText('1 registro encontrado')).toBeInTheDocument()
        expect(screen.getByText('Prova de Álgebra')).toBeInTheDocument()
        expect(
            screen.queryByText('Seminário de História'),
        ).not.toBeInTheDocument()

        const densityButton = screen.getByRole('button', { name: /Compacto/i })
        fireEvent.click(densityButton)
        expect(
            screen.getByRole('button', { name: /Confortável/i }),
        ).toBeInTheDocument()
    })

    it('OfficialDocumentSheet deve renderizar cabeçalho institucional, metadados e acionar impressão', () => {
        const onPrint = vi.fn()
        render(
            <OfficialDocumentSheet
                title="Declaração de Matrícula"
                documentCode="SEC-2026-00001"
                metadata={[
                    { label: 'Estudante', value: 'Maria Silva' },
                    { label: 'Turma', value: '9º Ano A' },
                ]}
                onPrint={onPrint}
            >
                <p>Conteúdo oficial do documento.</p>
            </OfficialDocumentSheet>,
        )

        expect(screen.getByText('Declaração de Matrícula')).toBeInTheDocument()
        expect(screen.getByText('Maria Silva')).toBeInTheDocument()
        expect(screen.getByText('9º Ano A')).toBeInTheDocument()
        expect(
            screen.getByText('Autenticação: SEC-2026-00001'),
        ).toBeInTheDocument()

        fireEvent.click(
            screen.getByRole('button', { name: /Imprimir \/ PDF/i }),
        )
        expect(onPrint).toHaveBeenCalledTimes(1)
    })
})
