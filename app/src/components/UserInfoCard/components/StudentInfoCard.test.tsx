import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { formatCep, formatCpf, formatDateBr } from '@/lib/formatters'
import { createFakeStudent, createFakeUser } from '@/testing/factories'
import { UserRole } from '@/types/user'
import { StudentInfoCard } from './StudentInfoCard'

describe('StudentInfoCard', () => {
    it('deve renderizar as informações do aluno formatadas', () => {
        const mockStudent = createFakeStudent()
        const mockStudentData = createFakeUser({
            role: UserRole.STUDENT,
            is_active: true,
            profile_details: mockStudent,
        })

        render(<StudentInfoCard data={mockStudentData} />)

        expect(screen.getByText('Informações do Aluno')).toBeInTheDocument()
        expect(screen.getByText(mockStudent.full_name)).toBeInTheDocument()
        expect(
            screen.getAllByText(mockStudent.registration_number).length,
        ).toBeGreaterThan(0)
        expect(screen.getByText(mockStudent.phone_number)).toBeInTheDocument()
        expect(
            screen.getAllByText(mockStudentData.email).length,
        ).toBeGreaterThan(0)
        expect(
            screen.getByText(formatCpf(mockStudent.cpf) as string),
        ).toBeInTheDocument()
        expect(
            screen.getByText(formatDateBr(mockStudent.birthday) as string),
        ).toBeInTheDocument()
        expect(
            screen.getByText(formatCep(mockStudent.address) as string),
        ).toBeInTheDocument()
        if (mockStudent.group_details) {
            expect(
                screen.getByText(mockStudent.group_details.full_name),
            ).toBeInTheDocument()
        }
        expect(screen.getAllByText('Estudante').length).toBeGreaterThan(0)
    })
})
