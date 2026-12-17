/**
 * Controls whether frontend data hooks return deterministic offline demo data
 * when the backend API is unreachable or empty.
 *
 * Disabled by default so local development talks honestly to the real Django API.
 * Opt-in explicitly with `NEXT_PUBLIC_USE_MOCKS=true` in `app/.env`.
 */
export function isMockModeEnabled(): boolean {
    return process.env.NEXT_PUBLIC_USE_MOCKS === 'true'
}
