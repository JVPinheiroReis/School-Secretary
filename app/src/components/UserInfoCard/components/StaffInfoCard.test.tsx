import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { formatAccountId } from '@/lib/formatters'
import { createFakeUser } from '@/testing/factories'
import { UserRole } from '@/types/user'
import { StaffInfoCard } from './StaffInfoCard'

describe('StaffInfoCard', () => {
    it('deve renderizar as informações do funcionário sem campos vazios desnecessários', () => {
        const mockStaffData = createFakeUser({
            id: 2,
            role: UserRole.STAFF,
            is_staff: true,
            is_active: true,
            profile_details: undefined,
        })

        render(<StaffInfoCard data={mockStaffData} />)

        expect(
            screen.getByText('Informações do Funcionário'),
        ).toBeInTheDocument()
        expect(screen.getByText(mockStaffData.name)).toBeInTheDocument()
        expect(screen.getAllByText(mockStaffData.email).length).toBeGreaterThan(
            0,
        )
        expect(screen.getAllByText('Secretaria').length).toBeGreaterThan(0)
        expect(screen.getByText('Conta ativa')).toBeInTheDocument()
        expect(screen.getByText('Ativa')).toBeInTheDocument()
        expect(screen.getAllByText(formatAccountId(2)).length).toBeGreaterThan(
            0,
        )
        expect(screen.queryByText('Não informado')).not.toBeInTheDocument()
    })
})
