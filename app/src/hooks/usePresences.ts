import { useCallback, useEffect, useState } from 'react'
import { ROUTES } from '@/config'
import { isAbortError } from '@/hooks/useFetchData'
import { isMockModeEnabled } from '@/mocks/config'
import { MOCK_ABSENCE_REPORT, MOCK_PRESENCES } from '@/mocks/schoolData'
import api from '@/services/api'
import type { AbsenceReportItem } from '@/types/academicReport'
import type { PresencePostProps, PresenceProps } from '@/types/presence'

export interface PresenceFilters {
    studentId?: number
    groupId?: number
    date?: string
}

export function usePresences(enabled = true, filters: PresenceFilters = {}) {
    const { studentId, groupId, date } = filters
    const [data, setData] = useState<PresenceProps[]>([])
    const [loading, setLoading] = useState(enabled)
    const [error, setError] = useState<string | null>(null)

    const fetchPresences = useCallback(
        async (signal?: AbortSignal) => {
            if (!enabled) {
                setLoading(false)
                return
            }

            setLoading(true)
            setError(null)

            try {
                const params = new URLSearchParams()
                if (studentId) params.set('student', String(studentId))
                if (groupId) params.set('group', String(groupId))
                if (date) params.set('date', date)
                const qs = params.toString()
                const url = qs ? `${ROUTES.PRESENCES}?${qs}` : ROUTES.PRESENCES

                const response = await api.get<PresenceProps[]>(
                    url,
                    signal ? { signal } : undefined,
                )
                let payload = Array.isArray(response.data) ? response.data : []

                if (isMockModeEnabled() && payload.length === 0) {
                    payload = MOCK_PRESENCES
                }

                if (!signal?.aborted) {
                    setData(payload)
                }
            } catch (err) {
                if (signal?.aborted || isAbortError(err)) return
                if (isMockModeEnabled()) {
                    setData(MOCK_PRESENCES)
                    setError(null)
                } else {
                    setData([])
                    setError(
                        'Não foi possível carregar os registros de frequência.',
                    )
                }
            } finally {
                if (!signal?.aborted) {
                    setLoading(false)
                }
            }
        },
        [enabled, studentId, groupId, date],
    )

    const createPresence = useCallback(async (payload: PresencePostProps) => {
        try {
            const response = await api.post<PresenceProps>(
                ROUTES.PRESENCES,
                payload,
            )
            setData((prev) => [response.data, ...prev])
            return response.data
        } catch (err) {
            setError('Não foi possível registrar a frequência.')
            throw err
        }
    }, [])

    const updatePresence = useCallback(
        async (id: number, payload: Partial<PresencePostProps>) => {
            try {
                const response = await api.patch<PresenceProps>(
                    `${ROUTES.PRESENCES}${id}/`,
                    payload,
                )
                setData((prev) =>
                    prev.map((item) => (item.id === id ? response.data : item)),
                )
                return response.data
            } catch (err) {
                setError('Não foi possível atualizar a frequência.')
                throw err
            }
        },
        [],
    )

    const deletePresence = useCallback(async (id: number) => {
        try {
            await api.delete(`${ROUTES.PRESENCES}${id}/`)
            setData((prev) => prev.filter((item) => item.id !== id))
        } catch (err) {
            setError('Não foi possível excluir o registro de frequência.')
            throw err
        }
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        void fetchPresences(controller.signal)
        return () => controller.abort()
    }, [fetchPresences])

    const refetch = useCallback(() => fetchPresences(), [fetchPresences])

    return {
        data,
        loading,
        error,
        refetch,
        createPresence,
        updatePresence,
        deletePresence,
    }
}

export function useAbsenceReport(enabled = true) {
    const [data, setData] = useState<AbsenceReportItem[]>([])
    const [loading, setLoading] = useState(enabled)
    const [error, setError] = useState<string | null>(null)

    const fetchAbsenceReport = useCallback(async () => {
        if (!enabled) {
            setLoading(false)
            return
        }

        setLoading(true)
        setError(null)

        try {
            const response = await api.get<AbsenceReportItem[]>(
                ROUTES.PRESENCES_ABSENCE_REPORT,
            )
            let payload = Array.isArray(response.data) ? response.data : []

            if (isMockModeEnabled() && payload.length === 0) {
                payload = MOCK_ABSENCE_REPORT
            }

            setData(payload)
        } catch {
            if (isMockModeEnabled()) {
                setData(MOCK_ABSENCE_REPORT)
                setError(null)
            } else {
                setData([])
                setError('Não foi possível carregar o relatório de faltas.')
            }
        } finally {
            setLoading(false)
        }
    }, [enabled])

    useEffect(() => {
        void fetchAbsenceReport()
    }, [fetchAbsenceReport])

    return {
        data,
        loading,
        error,
        refetch: fetchAbsenceReport,
    }
}
