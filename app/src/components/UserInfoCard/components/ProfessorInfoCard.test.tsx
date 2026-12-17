import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { formatCep, formatCpf, formatDateBr } from '@/lib/formatters'
import { createFakeProfessor, createFakeUser } from '@/testing/factories'
import { UserRole } from '@/types/user'
import { ProfessorInfoCard } from './ProfessorInfoCard'

describe('ProfessorInfoCard', () => {
    it('deve renderizar as informações do professor formatadas', () => {
        const mockProfessor = createFakeProfessor()
        const mockProfessorData = createFakeUser({
            role: UserRole.PROFESSOR,
            is_active: true,
            profile_details: mockProfessor,
        })

        render(<ProfessorInfoCard data={mockProfessorData} />)

        expect(screen.getByText('Informações do Professor')).toBeInTheDocument()
        expect(screen.getByText(mockProfessor.full_name)).toBeInTheDocument()
        expect(screen.getByText(mockProfessor.phone_number)).toBeInTheDocument()
        expect(
            screen.getAllByText(mockProfessorData.email).length,
        ).toBeGreaterThan(0)
        expect(
            screen.getByText(formatCpf(mockProfessor.cpf) as string),
        ).toBeInTheDocument()
        expect(
            screen.getByText(formatDateBr(mockProfessor.birthday) as string),
        ).toBeInTheDocument()
        expect(
            screen.getByText(formatCep(mockProfessor.address) as string),
        ).toBeInTheDocument()
        if (mockProfessor.subject_details) {
            expect(
                screen.getByText(String(mockProfessor.subject_details.id)),
            ).toBeInTheDocument()
        }
        expect(screen.getAllByText('Professor(a)').length).toBeGreaterThan(0)
    })
})
