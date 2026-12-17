import { useCallback, useEffect, useState } from 'react'
import { ROUTES } from '@/config'
import { isMockModeEnabled } from '@/mocks/config'
import { MOCK_GRADES } from '@/mocks/schoolData'
import api from '@/services/api'
import type { GradePostProps, GradeProps } from '@/types/grade'

export function useGrades(enabled = true) {
    const [data, setData] = useState<GradeProps[]>([])
    const [loading, setLoading] = useState(enabled)
    const [error, setError] = useState<string | null>(null)

    const fetchGrades = useCallback(async () => {
        if (!enabled) {
            setLoading(false)
            return
        }

        setLoading(true)
        setError(null)

        try {
            const response = await api.get<GradeProps[]>(ROUTES.GRADES)
            let payload = Array.isArray(response.data) ? response.data : []

            if (isMockModeEnabled() && payload.length === 0) {
                payload = MOCK_GRADES
            }

            setData(payload)
        } catch {
            if (isMockModeEnabled()) {
                setData(MOCK_GRADES)
                setError(null)
            } else {
                setData([])
                setError('Não foi possível carregar as notas.')
            }
        } finally {
            setLoading(false)
        }
    }, [enabled])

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
        void fetchGrades()
    }, [fetchGrades])

    return {
        data,
        loading,
        error,
        refetch: fetchGrades,
        createGrade,
        updateGrade,
        deleteGrade,
    }
}
