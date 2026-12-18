export function formatCpf(value?: string | null): string | null {
    if (!value) return null
    const digits = value.replace(/\D/g, '')
    if (digits.length !== 11) return value
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`
}

export function formatCep(value?: string | null): string | null {
    if (!value) return null
    const digits = value.replace(/\D/g, '')
    if (digits.length !== 8) return value
    return `${digits.slice(0, 5)}-${digits.slice(5)}`
}

export function formatDateBr(value?: string | null): string | null {
    if (!value) return null
    const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})/)
    if (!match) return value
    return `${match[3]}/${match[2]}/${match[1]}`
}

export function formatAccountId(id?: number | null): string {
    if (id === undefined || id === null) return '—'
    return `#${String(id).padStart(4, '0')}`
}

export function getLocalDateIso(date: Date = new Date()): string {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}
