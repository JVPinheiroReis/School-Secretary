import { useCallback, useEffect, useState } from 'react'
import { ROUTES } from '@/config'
import { isAbortError } from '@/hooks/useFetchData'
import { isMockModeEnabled } from '@/mocks/config'
import { MOCK_SUSPENSIONS, MOCK_WARNINGS } from '@/mocks/schoolData'
import api from '@/services/api'
import type {
    SuspensionPostProps,
    SuspensionProps,
    WarningPostProps,
    WarningProps,
} from '@/types/occurrence'

export interface OccurrenceFilters {
    studentId?: number
}

export function useWarnings(enabled = true, filters: OccurrenceFilters = {}) {
    const { studentId } = filters
    const [data, setData] = useState<WarningProps[]>([])
    const [loading, setLoading] = useState(enabled)
    const [error, setError] = useState<string | null>(null)

    const fetchWarnings = useCallback(
        async (signal?: AbortSignal) => {
            if (!enabled) {
                setLoading(false)
                return
            }

            setLoading(true)
            setError(null)

            try {
                const url = studentId
                    ? `${ROUTES.WARNINGS}?student=${studentId}`
                    : ROUTES.WARNINGS
                const response = await api.get<WarningProps[]>(
                    url,
                    signal ? { signal } : undefined,
                )
                let payload = Array.isArray(response.data) ? response.data : []

                if (isMockModeEnabled() && payload.length === 0) {
                    payload = MOCK_WARNINGS
                }

                if (!signal?.aborted) {
                    setData(payload)
                }
            } catch (err) {
                if (signal?.aborted || isAbortError(err)) return
                if (isMockModeEnabled()) {
                    setData(MOCK_WARNINGS)
                    setError(null)
                } else {
                    setData([])
                    setError('Não foi possível carregar as advertências.')
                }
            } finally {
                if (!signal?.aborted) {
                    setLoading(false)
                }
            }
        },
        [enabled, studentId],
    )

    const createWarning = useCallback(async (payload: WarningPostProps) => {
        try {
            const response = await api.post<WarningProps>(
                ROUTES.WARNINGS,
                payload,
            )
            setData((prev) => [response.data, ...prev])
            return response.data
        } catch (err) {
            setError('Não foi possível registrar a advertência.')
            throw err
        }
    }, [])

    const deleteWarning = useCallback(async (id: number) => {
        try {
            await api.delete(`${ROUTES.WARNINGS}${id}/`)
            setData((prev) => prev.filter((item) => item.id !== id))
        } catch (err) {
            setError('Não foi possível excluir a advertência.')
            throw err
        }
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        void fetchWarnings(controller.signal)
        return () => controller.abort()
    }, [fetchWarnings])

    const refetch = useCallback(() => fetchWarnings(), [fetchWarnings])

    return {
        data,
        loading,
        error,
        refetch,
        createWarning,
        deleteWarning,
    }
}

export function useSuspensions(
    enabled = true,
    filters: OccurrenceFilters = {},
) {
    const { studentId } = filters
    const [data, setData] = useState<SuspensionProps[]>([])
    const [loading, setLoading] = useState(enabled)
    const [error, setError] = useState<string | null>(null)

    const fetchSuspensions = useCallback(
        async (signal?: AbortSignal) => {
            if (!enabled) {
                setLoading(false)
                return
            }

            setLoading(true)
            setError(null)

            try {
                const url = studentId
                    ? `${ROUTES.SUSPENSIONS}?student=${studentId}`
                    : ROUTES.SUSPENSIONS
                const response = await api.get<SuspensionProps[]>(
                    url,
                    signal ? { signal } : undefined,
                )
                let payload = Array.isArray(response.data) ? response.data : []

                if (isMockModeEnabled() && payload.length === 0) {
                    payload = MOCK_SUSPENSIONS
                }

                if (!signal?.aborted) {
                    setData(payload)
                }
            } catch (err) {
                if (signal?.aborted || isAbortError(err)) return
                if (isMockModeEnabled()) {
                    setData(MOCK_SUSPENSIONS)
                    setError(null)
                } else {
                    setData([])
                    setError('Não foi possível carregar as suspensões.')
                }
            } finally {
                if (!signal?.aborted) {
                    setLoading(false)
                }
            }
        },
        [enabled, studentId],
    )

    const createSuspension = useCallback(
        async (payload: SuspensionPostProps) => {
            try {
                const response = await api.post<SuspensionProps>(
                    ROUTES.SUSPENSIONS,
                    payload,
                )
                setData((prev) => [response.data, ...prev])
                return response.data
            } catch (err) {
                setError('Não foi possível registrar a suspensão.')
                throw err
            }
        },
        [],
    )

    const deleteSuspension = useCallback(async (id: number) => {
        try {
            await api.delete(`${ROUTES.SUSPENSIONS}${id}/`)
            setData((prev) => prev.filter((item) => item.id !== id))
        } catch (err) {
            setError('Não foi possível excluir a suspensão.')
            throw err
        }
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        void fetchSuspensions(controller.signal)
        return () => controller.abort()
    }, [fetchSuspensions])

    const refetch = useCallback(() => fetchSuspensions(), [fetchSuspensions])

    return {
        data,
        loading,
        error,
        refetch,
        createSuspension,
        deleteSuspension,
    }
}
