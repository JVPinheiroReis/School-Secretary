import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { StudentSubjectGradesProps } from '@/types/student'
import { GradesTableCard } from './index'

const mockData: StudentSubjectGradesProps[] = [
    {
        subject: 'Math',
        grades: [10, 9, 8, 7],
    },
    {
        subject: 'Science',
        grades: [6, 5, 6, 5],
    },
    {
        subject: 'History',
        grades: [4, 4, 3, 4],
    },
]

describe('GradesTableCard', () => {
    it('deve renderizar o título e a descrição do card', () => {
        render(<GradesTableCard data={mockData} />)
        expect(screen.getByText('Boletim Escolar')).toBeInTheDocument()
        expect(
            screen.getByText(
                'Notas bimestrais por disciplina e média anual consolidada',
            ),
        ).toBeInTheDocument()
    })

    it('deve renderizar os cabeçalhos da tabela incluindo situação', () => {
        render(<GradesTableCard data={mockData} />)
        expect(screen.getByText('Matéria')).toBeInTheDocument()
        expect(screen.getByText('1º Bim')).toBeInTheDocument()
        expect(screen.getByText('2º Bim')).toBeInTheDocument()
        expect(screen.getByText('3º Bim')).toBeInTheDocument()
        expect(screen.getByText('4º Bim')).toBeInTheDocument()
        expect(screen.getByText('Média')).toBeInTheDocument()
        expect(screen.getByText('Situação')).toBeInTheDocument()
    })

    it('deve renderizar os dados e badges semânticos de situação corretamente', () => {
        render(<GradesTableCard data={mockData} />)

        mockData.forEach((subject) => {
            expect(screen.getByText(subject.subject)).toBeInTheDocument()
        })

        expect(screen.getByText('Aprovado')).toBeInTheDocument()
        expect(screen.getByText('Recuperação')).toBeInTheDocument()
        expect(screen.getByText('Atenção')).toBeInTheDocument()
    })

    it('deve lidar com notas ausentes', () => {
        const dataWithMissingGrades: StudentSubjectGradesProps[] = [
            {
                subject: 'Art',
                grades: [10, null, 9, 8],
            },
        ]
        render(<GradesTableCard data={dataWithMissingGrades} />)

        expect(screen.getByText('Art')).toBeInTheDocument()
        expect(screen.getByText('-')).toBeInTheDocument()
    })
})
