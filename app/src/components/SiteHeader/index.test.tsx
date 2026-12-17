import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SidebarProvider } from '@/components/ui/sidebar'
import { SCHOOL_INFO } from '@/lib/school'

import SiteHeader from './index'

vi.mock('@/components/ui/sidebar', async () => {
    const actual = await vi.importActual('@/components/ui/sidebar')
    return {
        ...actual,
        SidebarTrigger: () => <button type="button">Sidebar Trigger</button>,
    }
})

vi.mock('@/components/ThemeSwitcher', () => ({
    ThemeSwitcher: () => <button type="button">Theme Switcher</button>,
}))

vi.mock('@/components/school/CommandPalette', () => ({
    CommandPalette: () => null,
}))

describe('SiteHeader', () => {
    it('deve renderizar o cabeçalho institucional com breadcrumb, ano letivo e busca rápida', () => {
        render(
            <SidebarProvider>
                <SiteHeader />
            </SidebarProvider>,
        )

        expect(screen.getByText(SCHOOL_INFO.shortName)).toBeInTheDocument()
        expect(screen.getByText('Início')).toBeInTheDocument()
        expect(screen.getByText('Sidebar Trigger')).toBeInTheDocument()
        expect(screen.getByText('Theme Switcher')).toBeInTheDocument()
        expect(
            screen.getByRole('button', { name: /Abrir busca rápida/i }),
        ).toBeInTheDocument()
        expect(
            screen.getByText(
                `Ano Letivo ${SCHOOL_INFO.academicYear} · ${SCHOOL_INFO.currentTerm}`,
            ),
        ).toBeInTheDocument()
    })
})
