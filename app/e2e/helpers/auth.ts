import { expect, type Page } from '@playwright/test'

export const API_BASE = process.env.PLAYWRIGHT_API_URL || 'http://localhost:8000'

export const DEMO_ACCOUNTS = {
    root: {
        email: 'root@colegioexemplo.edu.br',
        password: 'root123',
    },
    staff: {
        email: 'secretaria@colegioexemplo.edu.br',
        password: 'dev123',
    },
    professor: {
        email: 'professor@colegioexemplo.edu.br',
        password: 'dev123',
    },
    student: {
        email: 'aluno@colegioexemplo.edu.br',
        password: 'dev123',
    },
    guardian: {
        email: 'responsavel@colegioexemplo.edu.br',
        password: 'dev123',
    },
} as const

export async function loginAs(page: Page, email: string, password: string) {
    await page.goto('/')
    await page.getByLabel('Email', { exact: true }).fill(email)
    await page.getByLabel('Senha', { exact: true }).fill(password)
    await page.getByRole('button', { name: /Entrar no Portal/i }).click()
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 })
}

export async function logout(page: Page) {
    await page.getByRole('button', { name: /Sair/i }).click()
    await expect(page).toHaveURL(/\/$/, { timeout: 10_000 })
}

export async function getAccessCookie(page: Page): Promise<string> {
    const cookies = await page.context().cookies()
    const accessCookie = cookies.find((c) => c.name === 'access')?.value
    expect(accessCookie).toBeTruthy()
    return accessCookie as string
}

export function futureIsoDate(daysFromNow: number): string {
    const date = new Date()
    date.setDate(date.getDate() + daysFromNow)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}
