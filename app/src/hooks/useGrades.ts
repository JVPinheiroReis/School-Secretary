import { useCallback, useEffect, useState } from 'react'
import { ROUTES } from '@/config'
import { isAbortError } from '@/hooks/useFetchData'
import { isMockModeEnabled } from '@/mocks/config'
import { MOCK_GRADES } from '@/mocks/schoolData'
import api from '@/services/api'
import type { GradePostProps, GradeProps } from '@/types/grade'

export interface GradeFilters {
    studentId?: number
    groupId?: number
    subjectId?: number
    year?: number
    bimester?: string
}

export function useGrades(enabled = true, filters: GradeFilters = {}) {
    const { studentId, groupId, subjectId, year, bimester } = filters
    const [data, setData] = useState<GradeProps[]>([])
    const [loading, setLoading] = useState(enabled)
    const [error, setError] = useState<string | null>(null)

    const fetchGrades = useCallback(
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
                if (subjectId) params.set('subject', String(subjectId))
                if (year) params.set('year', String(year))
                if (bimester) params.set('bimester', bimester)
                const qs = params.toString()
                const url = qs ? `${ROUTES.GRADES}?${qs}` : ROUTES.GRADES

                const response = await api.get<GradeProps[]>(
                    url,
                    signal ? { signal } : undefined,
                )
                let payload = Array.isArray(response.data) ? response.data : []

                if (isMockModeEnabled() && payload.length === 0) {
                    payload = MOCK_GRADES
                }

                if (!signal?.aborted) {
                    setData(payload)
                }
            } catch (err) {
                if (signal?.aborted || isAbortError(err)) return
                if (isMockModeEnabled()) {
                    setData(MOCK_GRADES)
                    setError(null)
                } else {
                    setData([])
                    setError('Não foi possível carregar as notas.')
                }
            } finally {
                if (!signal?.aborted) {
                    setLoading(false)
                }
            }
        },
        [enabled, studentId, groupId, subjectId, year, bimester],
    )

    const createGrade = useCallback(async (payload: GradePostProps) => {
        try {
            const response = await api.post<GradeProps>(ROUTES.GRADES, payload)
            setData((prev) => [response.data, ...prev])
            return response.data
        } catch (err) {
            setError('Não foi possível lançar a nota.')
            throw err
        }
    }, [])

    const updateGrade = useCallback(
        async (id: number, payload: Partial<GradePostProps>) => {
            try {
                const response = await api.patch<GradeProps>(
                    `${ROUTES.GRADES}${id}/`,
                    payload,
                )
                setData((prev) =>
                    prev.map((item) => (item.id === id ? response.data : item)),
                )
                return response.data
            } catch (err) {
                setError('Não foi possível atualizar a nota.')
                throw err
            }
        },
        [],
    )

    const deleteGrade = useCallback(async (id: number) => {
        try {
            await api.delete(`${ROUTES.GRADES}${id}/`)
            setData((prev) => prev.filter((item) => item.id !== id))
        } catch (err) {
            setError('Não foi possível excluir a nota.')
            throw err
        }
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        void fetchGrades(controller.signal)
        return () => controller.abort()
    }, [fetchGrades])

    const refetch = useCallback(() => fetchGrades(), [fetchGrades])

    return {
        data,
        loading,
        error,
        refetch,
        createGrade,
        updateGrade,
        deleteGrade,
    }
}
