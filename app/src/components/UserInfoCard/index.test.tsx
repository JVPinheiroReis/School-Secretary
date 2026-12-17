import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { formatCep, formatCpf, formatDateBr } from '@/lib/formatters'
import {
    createFakeGuardian,
    createFakeProfessor,
    createFakeStudent,
    createFakeUser,
} from '@/testing/factories'
import { UserRole } from '@/types/user'
import { UserInfoCard } from './index'

describe('UserInfoCard', () => {
    it('deve renderizar as informações do aluno', () => {
        const mockStudent = createFakeStudent()
        const mockStudentData = createFakeUser({
            role: UserRole.STUDENT,
            is_active: true,
            profile_details: mockStudent,
        })

        render(<UserInfoCard data={mockStudentData} />)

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

    it('deve renderizar as informações do responsável', () => {
        const mockGuardian = createFakeGuardian()
        const mockGuardianData = createFakeUser({
            role: UserRole.GUARDIAN,
            is_active: true,
            profile_details: mockGuardian,
        })

        render(<UserInfoCard data={mockGuardianData} />)

        expect(
            screen.getByText('Informações do Responsável'),
        ).toBeInTheDocument()
        expect(screen.getByText(mockGuardian.full_name)).toBeInTheDocument()
        expect(screen.getByText('Responsável por')).toBeInTheDocument()
        expect(screen.getByText(mockGuardian.phone_number)).toBeInTheDocument()
        expect(
            screen.getAllByText(mockGuardianData.email).length,
        ).toBeGreaterThan(0)
        expect(
            screen.getByText(formatCpf(mockGuardian.cpf) as string),
        ).toBeInTheDocument()
        expect(
            screen.getByText(formatDateBr(mockGuardian.birthday) as string),
        ).toBeInTheDocument()
        expect(
            screen.getByText(formatCep(mockGuardian.address) as string),
        ).toBeInTheDocument()
        expect(screen.getAllByText('Responsável').length).toBeGreaterThan(0)
    })

    it('deve renderizar as informações do professor', () => {
        const mockProfessor = createFakeProfessor()
        const mockProfessorData = createFakeUser({
            role: UserRole.PROFESSOR,
            is_active: true,
            profile_details: mockProfessor,
        })

        render(<UserInfoCard data={mockProfessorData} />)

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
