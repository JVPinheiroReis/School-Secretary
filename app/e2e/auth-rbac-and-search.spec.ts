import { expect, test } from '@playwright/test'
import { DEMO_ACCOUNTS, loginAs } from './helpers/auth'

test.describe('Autenticação, RBAC e Busca Global (Ctrl+K)', () => {
    test('credenciais inválidas exibem erro em português e mantêm usuário no login', async ({
        page,
    }) => {
        await page.goto('/')
        await page
            .getByLabel('Email', { exact: true })
            .fill('invalido@colegioexemplo.edu.br')
        await page.getByLabel('Senha', { exact: true }).fill('senha-errada')
        await page.getByRole('button', { name: /Entrar no Portal/i }).click()

        await expect(page).toHaveURL(/\/$/)
        await expect(
            page.getByText(/Login falhou|Verifique email e senha/i),
        ).toBeVisible()
    })

    test('aluno tem acesso restrito na sidebar e em /users sem loop de 403', async ({
        page,
    }) => {
        await loginAs(
            page,
            DEMO_ACCOUNTS.student.email,
            DEMO_ACCOUNTS.student.password,
        )

        const sidebar = page.locator('[data-slot="sidebar"]')
        await expect(sidebar.getByRole('link', { name: /Aulas/i })).toBeVisible()
        await expect(
            sidebar.getByRole('link', { name: /Histórico Escolar/i }),
        ).toBeVisible()
        await expect(
            sidebar.getByRole('link', { name: /Diário de Classe/i }),
        ).toHaveCount(0)
        await expect(
            sidebar.getByRole('link', { name: /Usuários/i }),
        ).toHaveCount(0)
        await expect(
            sidebar.getByRole('link', { name: /Auditoria/i }),
        ).toHaveCount(0)

        await page.goto('/users')
        await expect(page).toHaveURL(/\/users/)
        await expect(
            page.getByText(
                /Você não possui permissão para gerenciar contas de usuários/i,
            ),
        ).toBeVisible()
    })

    test('secretaria vê Aulas/Usuários/Auditoria e navega via Busca Global (Ctrl+K)', async ({
        page,
    }) => {
        await loginAs(
            page,
            DEMO_ACCOUNTS.staff.email,
            DEMO_ACCOUNTS.staff.password,
        )

        const sidebar = page.locator('[data-slot="sidebar"]')
        await expect(sidebar.getByRole('link', { name: /Aulas/i })).toBeVisible()
        await expect(
            sidebar.getByRole('link', { name: /Usuários/i }),
        ).toBeVisible()
        await expect(
            sidebar.getByRole('link', { name: /Auditoria/i }),
        ).toBeVisible()

        await page.getByRole('button', { name: /Abrir busca rápida/i }).click()
        const searchInput = page.getByPlaceholder(/Buscar estudantes, eventos/i)
        await expect(searchInput).toBeVisible()
        await searchInput.fill('Mariana')

        const resultItem = page
            .locator('[cmdk-item]')
            .filter({ hasText: 'Mariana Costa Ferreira' })
            .first()
        await expect(resultItem).toBeVisible()
        await resultItem.click()

        await expect(page).toHaveURL(/\/academic-record\?studentId=\d+/)
        await expect(
            page.getByRole('heading', { name: 'Histórico Acadêmico' }),
        ).toBeVisible()
    })
})
