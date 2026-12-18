import { expect, test } from '@playwright/test'
import { DEMO_ACCOUNTS, futureIsoDate, loginAs, logout } from './helpers/auth'

test.describe('Operações Escolares — Salas, Reuniões, Chamados, Agenda e Eventos', () => {
    test('professor reserva sala, conflito é bloqueado e reserva é cancelada', async ({
        page,
    }) => {
        const targetDate = futureIsoDate(10)

        await loginAs(
            page,
            DEMO_ACCOUNTS.professor.email,
            DEMO_ACCOUNTS.professor.password,
        )
        await page.goto('/rooms')
        await expect(
            page.getByRole('heading', { name: 'Salas e Laboratórios' }),
        ).toBeVisible()

        // Cria primeira reserva
        await page.getByRole('button', { name: /Reservar Sala/i }).click()
        const dialog = page.getByRole('dialog')
        await dialog.getByRole('combobox').click()
        await page
            .getByRole('option', { name: /Laboratório de Ciências/i })
            .click()
        await dialog.locator('input[type="date"]').fill(targetDate)
        const timeInputs = dialog.locator('input[type="time"]')
        await timeInputs.nth(0).fill('10:00')
        await timeInputs.nth(1).fill('11:00')
        await dialog
            .getByPlaceholder(/Aula prática de óptica/i)
            .fill('Aula E2E de Física')
        await dialog.getByRole('button', { name: /Confirmar reserva/i }).click()

        const reservationRow = page
            .locator('tr', { hasText: 'Aula E2E de Física' })
            .first()
        await expect(reservationRow).toBeVisible()

        // Tenta criar reserva conflitante no mesmo horário
        await page.getByRole('button', { name: /Reservar Sala/i }).click()
        const conflictDialog = page.getByRole('dialog')
        await conflictDialog.getByRole('combobox').click()
        await page
            .getByRole('option', { name: /Laboratório de Ciências/i })
            .click()
        await conflictDialog.locator('input[type="date"]').fill(targetDate)
        const conflictTimes = conflictDialog.locator('input[type="time"]')
        await conflictTimes.nth(0).fill('10:30')
        await conflictTimes.nth(1).fill('11:30')
        await conflictDialog
            .getByPlaceholder(/Aula prática de óptica/i)
            .fill('Conflito E2E')
        await conflictDialog
            .getByRole('button', { name: /Confirmar reserva/i })
            .click()

        await expect(
            conflictDialog.getByText(/conflito|já possui reserva|ocupada|conflicting/i),
        ).toBeVisible()
        await conflictDialog.getByRole('button', { name: /Cancelar/i }).click()

        // Cancela a reserva criada
        await reservationRow
            .getByRole('button', { name: /Cancelar reserva/i })
            .click()
        await expect(
            page.locator('tr', { hasText: 'Aula E2E de Física' }),
        ).toHaveCount(0)
    })

    test('professor publica horário de reunião e responsável realiza agendamento', async ({
        page,
    }) => {
        const slotDate = futureIsoDate(12)

        await loginAs(
            page,
            DEMO_ACCOUNTS.professor.email,
            DEMO_ACCOUNTS.professor.password,
        )
        await page.goto('/meetings')
        await expect(
            page.getByRole('heading', { name: 'Reuniões de Pais' }),
        ).toBeVisible()

        await page
            .getByRole('button', { name: /Disponibilizar Horário/i })
            .click()
        const createDialog = page.getByRole('dialog')
        await createDialog.locator('input[type="date"]').fill(slotDate)
        const timeInputs = createDialog.locator('input[type="time"]')
        await timeInputs.nth(0).fill('15:00')
        await timeInputs.nth(1).fill('15:30')
        await createDialog
            .getByRole('button', { name: /Publicar horário/i })
            .click()

        const availableRow = page
            .locator('tr', { hasText: '15:00' })
            .filter({ hasText: 'Disponível' })
            .first()
        await expect(availableRow).toBeVisible()

        await logout(page)
        await loginAs(
            page,
            DEMO_ACCOUNTS.guardian.email,
            DEMO_ACCOUNTS.guardian.password,
        )
        await page.goto('/meetings')
        const guardianRow = page
            .locator('tr', { hasText: '15:00' })
            .filter({ hasText: 'Disponível' })
            .first()
        await expect(guardianRow).toBeVisible()
        await guardianRow.getByRole('button', { name: /Agendar/i }).click()

        const bookDialog = page.getByRole('dialog')
        await bookDialog
            .getByPlaceholder(/Acompanhamento de desempenho/i)
            .fill('Conversa E2E sobre evolução escolar')
        await bookDialog
            .getByRole('button', { name: /Confirmar reserva/i })
            .click()

        const bookedRow = page
            .locator('tr', { hasText: 'Conversa E2E sobre evolução escolar' })
            .first()
        await expect(bookedRow).toBeVisible()
        await expect(bookedRow).toContainText('Reservado')
    })

    test('responsável abre chamado protocolado e secretaria responde', async ({
        page,
    }) => {
        await loginAs(
            page,
            DEMO_ACCOUNTS.guardian.email,
            DEMO_ACCOUNTS.guardian.password,
        )
        await page.goto('/tickets')
        await expect(
            page.getByRole('heading', { name: 'Chamados à Secretaria' }),
        ).toBeVisible()

        await page.getByRole('button', { name: /Novo Chamado/i }).click()
        const dialog = page.getByRole('dialog')
        await dialog
            .getByPlaceholder(/Solicitação de declaração/i)
            .fill('Declaração E2E de matrícula')
        await dialog
            .locator('textarea')
            .fill('Preciso de uma segunda via assinada para transporte.')
        await dialog.getByRole('button', { name: /Abrir chamado/i }).click()

        const ticketBtn = page
            .getByRole('button', { name: /Declaração E2E de matrícula/i })
            .first()
        await expect(ticketBtn).toBeVisible()
        await expect(ticketBtn).toContainText(/SEC-\d{4}-\d+/)

        await logout(page)
        await loginAs(
            page,
            DEMO_ACCOUNTS.staff.email,
            DEMO_ACCOUNTS.staff.password,
        )
        await page.goto('/tickets')
        await page
            .getByRole('button', { name: /Declaração E2E de matrícula/i })
            .first()
            .click()

        await page
            .getByPlaceholder(/Escreva sua resposta/i)
            .fill('Documento pronto para retirada na secretaria.')
        await page.getByRole('button', { name: /^Enviar$/i }).click()

        await expect(
            page.getByText('Documento pronto para retirada na secretaria.'),
        ).toBeVisible()
    })

    test('estudante envia entrega na Agenda e se inscreve/cancela em Evento', async ({
        page,
    }) => {
        await loginAs(
            page,
            DEMO_ACCOUNTS.student.email,
            DEMO_ACCOUNTS.student.password,
        )

        // Agenda: envio de link de trabalho
        await page.goto('/agenda')
        await expect(
            page.getByRole('heading', { name: /Agenda/i }),
        ).toBeVisible()
        const redacaoRow = page
            .locator('tr', { hasText: /Redação Dissertativo/i })
            .first()
        await expect(redacaoRow).toBeVisible()
        await redacaoRow.getByRole('button', { name: /Entregar/i }).click()

        const subDialog = page.getByRole('dialog')
        await subDialog
            .locator('#sub-link')
            .fill('https://example.com/entrega-e2e')
        await subDialog.locator('#sub-notes').fill('Entrega realizada via E2E')
        await subDialog
            .getByRole('button', { name: /Enviar entrega/i })
            .click()
        await expect(
            page.getByText(/Trabalho entregue com sucesso/i),
        ).toBeVisible()
        await expect(
            subDialog.locator('table').getByText(/Entrega realizada via E2E/i),
        ).toBeVisible()
        await subDialog.getByRole('button', { name: /Fechar/i }).click()
        await expect(subDialog).toBeHidden()

        // Eventos: inscrição e cancelamento
        await page.goto('/events')
        await page.getByRole('tab', { name: /Eventos \(/i }).click()
        const eventCard = page
            .locator('[data-slot="card"]')
            .filter({ hasText: 'Mostra Cultural e Científica' })
            .first()
        await eventCard.getByRole('button', { name: /Ver detalhes/i }).click()

        const eventDialog = page.getByRole('dialog')
        await eventDialog
            .getByRole('button', { name: /^Inscrever-se$/i })
            .click()
        await expect(
            page.getByText(/Inscrição realizada com sucesso/i),
        ).toBeVisible()

        await eventDialog
            .getByRole('button', { name: /Cancelar inscrição/i })
            .click()
        await expect(
            page.getByText(/Inscrição cancelada/i),
        ).toBeVisible()
    })
})
