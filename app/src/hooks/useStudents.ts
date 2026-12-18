import { useCallback, useEffect, useState } from 'react'
import { ROUTES } from '@/config'
import { isAbortError } from '@/hooks/useFetchData'
import { isMockModeEnabled } from '@/mocks/config'
import { MOCK_STUDENTS } from '@/mocks/schoolData'
import api from '@/services/api'
import type { StudentProps } from '@/types/student'

export interface UseStudentsOptions {
    compact?: boolean
    groupId?: number
}

export function useStudents(enabled = true, options: UseStudentsOptions = {}) {
    const compact = options.compact ?? true
    const groupId = options.groupId
    const [data, setData] = useState<StudentProps[]>([])
    const [loading, setLoading] = useState(enabled)
    const [error, setError] = useState<string | null>(null)

    const fetchStudents = useCallback(
        async (signal?: AbortSignal) => {
            if (!enabled) {
                setLoading(false)
                return
            }

            setLoading(true)
            setError(null)

            try {
                const params = new URLSearchParams()
                if (compact) params.set('compact', 'true')
                if (groupId) params.set('group', String(groupId))
                const qs = params.toString()
                const url = qs ? `${ROUTES.STUDENTS}?${qs}` : ROUTES.STUDENTS

                const response = await api.get<StudentProps[]>(
                    url,
                    signal ? { signal } : undefined,
                )
                let payload = Array.isArray(response.data) ? response.data : []

                if (isMockModeEnabled() && payload.length === 0) {
                    payload = MOCK_STUDENTS
                }

                if (!signal?.aborted) {
                    setData(payload)
                }
            } catch (err) {
                if (signal?.aborted || isAbortError(err)) return
                if (isMockModeEnabled()) {
                    setData(MOCK_STUDENTS)
                    setError(null)
                } else {
                    setData([])
                    setError('Não foi possível carregar a lista de alunos.')
                }
            } finally {
                if (!signal?.aborted) {
                    setLoading(false)
                }
            }
        },
        [enabled, compact, groupId],
    )

    useEffect(() => {
        const controller = new AbortController()
        void fetchStudents(controller.signal)
        return () => controller.abort()
    }, [fetchStudents])

    const refetch = useCallback(() => fetchStudents(), [fetchStudents])

    return {
        data,
        loading,
        error,
        refetch,
    }
}
