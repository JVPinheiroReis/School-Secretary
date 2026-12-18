import { useCallback, useEffect, useState } from 'react'
import { ROUTES } from '@/config'
import { isMockModeEnabled } from '@/mocks/config'
import { MOCK_SUSPENSIONS, MOCK_WARNINGS } from '@/mocks/schoolData'
import api from '@/services/api'
import type {
    SuspensionPostProps,
    SuspensionProps,
    WarningPostProps,
    WarningProps,
} from '@/types/occurrence'

export function useWarnings(enabled = true) {
    const [data, setData] = useState<WarningProps[]>([])
    const [loading, setLoading] = useState(enabled)
    const [error, setError] = useState<string | null>(null)

    const fetchWarnings = useCallback(async () => {
        if (!enabled) {
            setLoading(false)
            return
        }

        setLoading(true)
        setError(null)

        try {
            const response = await api.get<WarningProps[]>(ROUTES.WARNINGS)
            let payload = Array.isArray(response.data) ? response.data : []

            if (isMockModeEnabled() && payload.length === 0) {
                payload = MOCK_WARNINGS
            }

            setData(payload)
        } catch {
            if (isMockModeEnabled()) {
                setData(MOCK_WARNINGS)
                setError(null)
            } else {
                setData([])
                setError('Não foi possível carregar as advertências.')
            }
        } finally {
            setLoading(false)
        }
    }, [enabled])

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
        void fetchWarnings()
    }, [fetchWarnings])

    return {
        data,
        loading,
        error,
        refetch: fetchWarnings,
        createWarning,
        deleteWarning,
    }
}

export function useSuspensions(enabled = true) {
    const [data, setData] = useState<SuspensionProps[]>([])
    const [loading, setLoading] = useState(enabled)
    const [error, setError] = useState<string | null>(null)

    const fetchSuspensions = useCallback(async () => {
        if (!enabled) {
            setLoading(false)
            return
        }

        setLoading(true)
        setError(null)

        try {
            const response = await api.get<SuspensionProps[]>(
                ROUTES.SUSPENSIONS,
            )
            let payload = Array.isArray(response.data) ? response.data : []

            if (isMockModeEnabled() && payload.length === 0) {
                payload = MOCK_SUSPENSIONS
            }

            setData(payload)
        } catch {
            if (isMockModeEnabled()) {
                setData(MOCK_SUSPENSIONS)
                setError(null)
            } else {
                setData([])
                setError('Não foi possível carregar as suspensões.')
            }
        } finally {
            setLoading(false)
        }
    }, [enabled])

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
        void fetchSuspensions()
    }, [fetchSuspensions])

    return {
        data,
        loading,
        error,
        refetch: fetchSuspensions,
        createSuspension,
        deleteSuspension,
    }
}
