import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { formatCep, formatCpf, formatDateBr } from '@/lib/formatters'
import { createFakeGuardian, createFakeUser } from '@/testing/factories'
import { UserRole } from '@/types/user'
import { GuardianInfoCard } from './GuardianInfoCard'

describe('GuardianInfoCard', () => {
    it('deve renderizar as informações do responsável formatadas', () => {
        const mockGuardian = createFakeGuardian()
        const mockGuardianData = createFakeUser({
            role: UserRole.GUARDIAN,
            is_active: true,
            profile_details: mockGuardian,
        })

        render(<GuardianInfoCard data={mockGuardianData} />)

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
})
