import { describe, expect, it } from 'vitest'
import {
    formatAccountId,
    formatCep,
    formatCpf,
    formatDateBr,
    getLocalDateIso,
} from './formatters'

describe('formatters', () => {
    it('formats CPF, CEP, BR date, and account ID', () => {
        expect(formatCpf('52998224725')).toBe('529.982.247-25')
        expect(formatCep('01310100')).toBe('01310-100')
        expect(formatDateBr('2026-12-18')).toBe('18/12/2026')
        expect(formatAccountId(7)).toBe('#0007')
    })

    it('returns local YYYY-MM-DD date without UTC shift', () => {
        const lateLocalDate = new Date(2026, 11, 18, 23, 45, 0)
        expect(getLocalDateIso(lateLocalDate)).toBe('2026-12-18')

        const earlyLocalDate = new Date(2026, 0, 5, 0, 15, 0)
        expect(getLocalDateIso(earlyLocalDate)).toBe('2026-01-05')
    })
})
