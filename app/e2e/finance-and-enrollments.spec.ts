import { expect, test } from '@playwright/test'
import {
    API_BASE,
    DEMO_ACCOUNTS,
    futureIsoDate,
    getAccessCookie,
    loginAs,
    logout,
} from './helpers/auth'

test.describe('Financeiro (Pix/Recibo) e Rematrícula Online', () => {
    test('secretaria cria mensalidade e responsável quita via Pix com recibo PDF', async ({
        page,
        request,
    }) => {
        const dueDate = futureIsoDate(15)
        const refMonth = `${dueDate.slice(0, 7)}-01`

        // 1. Secretaria gera nova mensalidade para Mariana
        await loginAs(
            page,
            DEMO_ACCOUNTS.staff.email,
            DEMO_ACCOUNTS.staff.password,
        )
        await page.goto('/finance')
        await expect(
            page.getByRole('heading', { name: 'Gestão Financeira' }),
        ).toBeVisible()

        await page.getByRole('button', { name: /Nova Mensalidade/i }).click()
        const createDialog = page.getByRole('dialog')
        await expect(
            createDialog.getByRole('heading', { name: 'Nova Mensalidade' }),
        ).toBeVisible()

        await createDialog.getByRole('combobox').click()
        await page
            .getByRole('option', { name: /Mariana Costa Ferreira/i })
            .click()
        await createDialog.locator('input[type="number"]').fill('780.50')
        const dateInputs = createDialog.locator('input[type="date"]')
        await dateInputs.nth(0).fill(refMonth)
        await dateInputs.nth(1).fill(dueDate)
        await createDialog
            .getByRole('button', { name: /Gerar mensalidade/i })
            .click()

        await expect(page.getByText('780,50').first()).toBeVisible()

        // 2. Responsável acessa Financeiro, abre Pix e confirma pagamento
        await logout(page)
        await loginAs(
            page,
            DEMO_ACCOUNTS.guardian.email,
            DEMO_ACCOUNTS.guardian.password,
        )
        await page.goto('/finance')
        const tuitionRow = page.locator('tr', { hasText: '780,50' }).first()
        await expect(tuitionRow).toBeVisible()
        await tuitionRow
            .getByRole('button', { name: /Pagar \(Pix\/Boleto\)/i })
            .click()

        const payDialog = page.getByRole('dialog')
        await expect(payDialog.getByAltText('QR Code Pix')).toBeVisible()
        await expect(payDialog.locator('code')).toContainText('BR.GOV.BCB.PIX')
        await payDialog
            .getByRole('button', { name: /Confirmar pagamento/i })
            .click()

        await expect(tuitionRow).toContainText('Paga')
        await expect(
            tuitionRow.getByRole('button', { name: /Recibo PDF/i }),
        ).toBeVisible()

        // 3. Valida recibo PDF diretamente na API autenticada
        const token = await getAccessCookie(page)
        const listRes = await request.get(`${API_BASE}/students/tuitions/`, {
            headers: { Authorization: `Bearer ${token}` },
        })
        const tuitions = (await listRes.json()) as Array<{
            id: number
            amount: string
            status: string
        }>
        const paidTuition = tuitions.find(
            (t) => Number(t.amount) === 780.5 && t.status === 'PAID',
        )
        expect(paidTuition).toBeTruthy()

        const receiptRes = await request.get(
            `${API_BASE}/students/tuitions/${paidTuition?.id}/download-receipt/`,
            { headers: { Authorization: `Bearer ${token}` } },
        )
        expect(receiptRes.status()).toBe(200)
        expect(receiptRes.headers()['content-type']).toContain(
            'application/pdf',
        )
    })

    test('responsável solicita rematrícula e secretaria aprova', async ({
        page,
    }) => {
        // 1. Responsável envia solicitação de rematrícula
        await loginAs(
            page,
            DEMO_ACCOUNTS.guardian.email,
            DEMO_ACCOUNTS.guardian.password,
        )
        await page.goto('/enrollments')
        await expect(
            page.getByRole('heading', { name: 'Matrículas e Contratos' }),
        ).toBeVisible()

        await page
            .getByRole('button', { name: /Solicitar Rematrícula/i })
            .click()
        const dialog = page.getByRole('dialog')
        await dialog.getByRole('combobox').click()
        await page
            .getByRole('option', { name: /1º Ano A — Ensino Médio/i })
            .click()
        await dialog.locator('input[type="number"]').fill('2027')
        await dialog
            .getByRole('button', { name: /Enviar solicitação/i })
            .click()

        const pendingRow = page
            .locator('tr', { hasText: '1º Ano A — Ensino Médio' })
            .filter({ hasText: '2027' })
            .first()
        await expect(pendingRow).toBeVisible()
        await expect(pendingRow).toContainText('Pendente')

        // 2. Secretaria aprova a solicitação
        await logout(page)
        await loginAs(
            page,
            DEMO_ACCOUNTS.staff.email,
            DEMO_ACCOUNTS.staff.password,
        )
        await page.goto('/enrollments')
        const staffRow = page
            .locator('tr', { hasText: '1º Ano A — Ensino Médio' })
            .filter({ hasText: '2027' })
            .first()
        await expect(staffRow).toBeVisible()
        await staffRow.getByRole('button', { name: /Aprovar/i }).click()

        await expect(staffRow).toContainText('Aprovada')
    })
})
