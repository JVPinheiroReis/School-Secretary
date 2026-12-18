import { expect, test } from '@playwright/test'
import {
    API_BASE,
    DEMO_ACCOUNTS,
    getAccessCookie,
    loginAs,
    logout,
} from './helpers/auth'

test.describe('Jornada Acadêmica Crítica — School Secretary', () => {
    test('PWA manifest responde corretamente', async ({ request }) => {
        const res = await request.get('/manifest.webmanifest')
        expect(res.status()).toBe(200)
        const manifest = await res.json()
        expect(manifest.display).toBe('standalone')
        expect(manifest.short_name).toContain('Secretaria')
    })

    test('Login → lançamento de nota no Diário → visualização pelo aluno → download de PDF', async ({
        page,
        request,
    }) => {
        // 1. Login como Direção/Secretaria (root)
        await loginAs(page, DEMO_ACCOUNTS.root.email, DEMO_ACCOUNTS.root.password)

        // 2. Navegar ao Diário de Classe e lançar/editar nota de Mariana Costa Ferreira
        await page.goto('/diary')
        await expect(
            page.getByRole('heading', { name: 'Diário de Classe' }),
        ).toBeVisible()

        const groupTrigger = page.locator('#diary-grades-group')
        await groupTrigger.click()
        await page.getByRole('option', { name: /9º Ano A/i }).click()

        const marianaRow = page.locator('tr', {
            hasText: 'Mariana Costa Ferreira',
        })
        await expect(marianaRow).toBeVisible()

        await marianaRow
            .getByRole('button', { name: /Editar|Lançar/i })
            .click()
        const gradeInput = page.getByLabel(/Nota \(0,0 a 10,0\)/i)
        await gradeInput.fill('9.4')
        await page.getByRole('button', { name: /Salvar nota/i }).click()

        await expect(marianaRow).toContainText('9.4')

        // 3. Logout e login como aluna (Mariana)
        await logout(page)
        await loginAs(
            page,
            DEMO_ACCOUNTS.student.email,
            DEMO_ACCOUNTS.student.password,
        )

        // 4. Visualizar nota no Histórico Acadêmico e validar PDF via API autenticada
        await page.goto('/academic-record')
        await expect(
            page.getByRole('heading', { name: 'Histórico Acadêmico' }),
        ).toBeVisible()
        await expect(page.getByText('Mariana Costa Ferreira')).toBeVisible()
        await expect(page.getByText('9.4').first()).toBeVisible()

        const accessCookie = await getAccessCookie(page)
        const meRes = await request.get(`${API_BASE}/users/me/`, {
            headers: { Authorization: `Bearer ${accessCookie}` },
        })
        const me = await meRes.json()
        const studentId = me.profile_details.id

        const pdfRes = await request.get(
            `${API_BASE}/students/${studentId}/download-academic-report/`,
            { headers: { Authorization: `Bearer ${accessCookie}` } },
        )
        expect(pdfRes.status()).toBe(200)
        expect(pdfRes.headers()['content-type']).toContain('application/pdf')

        // 5. Conferir Carteirinha Estudantil Digital no Perfil
        await page.goto('/profile')
        await page.getByRole('tab', { name: /Carteirinha Digital/i }).click()
        await expect(
            page.getByText('Carteirinha Estudantil Digital'),
        ).toBeVisible()
        await expect(
            page.getByAltText(/QR Code de validação da carteirinha/i),
        ).toBeVisible()
    })
})
