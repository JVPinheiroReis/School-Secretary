import { useCallback, useEffect, useState } from 'react'
import { ROUTES } from '@/config'
import { isMockModeEnabled } from '@/mocks/config'
import { getMockLessons } from '@/mocks/schoolData'
import api from '@/services/api'
import type { LessonPostProps, LessonProps } from '@/types/lesson'

export function useLessons() {
    const [data, setData] = useState<LessonProps[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const fetchLessons = useCallback(async () => {
        setLoading(true)
        setError(null)

        try {
            const response = await api.get<LessonProps[]>(`${ROUTES.LESSONS}`)
            let payload = Array.isArray(response.data) ? response.data : []

            if (isMockModeEnabled() && payload.length === 0) {
                payload = getMockLessons()
            }

            setData(payload)
        } catch {
            if (isMockModeEnabled()) {
                setData(getMockLessons())
                setError(null)
            } else {
                setData([])
                setError('Não foi possível carregar as aulas.')
            }
        } finally {
            setLoading(false)
        }
    }, [])

    const createLesson = useCallback(async (lesson: LessonPostProps) => {
        try {
            const response = await api.post<LessonProps>(
                `${ROUTES.LESSONS}`,
                lesson,
            )
            setData((prev) => [...prev, response.data])
            return response.data
        } catch (err) {
            setError('Não foi possível criar a aula.')
            throw err
        }
    }, [])

    const updateLesson = useCallback(
        async (id: number, lesson: Partial<LessonPostProps>) => {
            try {
                const response = await api.patch<LessonProps>(
                    `${ROUTES.LESSONS}${id}/`,
                    lesson,
                )
                setData((prev) =>
                    prev.map((item) => (item.id === id ? response.data : item)),
                )
                return response.data
            } catch (err) {
                setError('Não foi possível atualizar a aula.')
                throw err
            }
        },
        [],
    )

    const deleteLesson = useCallback(async (id: number) => {
        try {
            await api.delete(`${ROUTES.LESSONS}${id}/`)
            setData((prev) => prev.filter((item) => item.id !== id))
        } catch (err) {
            setError('Não foi possível excluir a aula.')
            throw err
        }
    }, [])

    useEffect(() => {
        void fetchLessons()
    }, [fetchLessons])

    return {
        data,
        loading,
        error,
        refetch: fetchLessons,
        createLesson,
        updateLesson,
        deleteLesson,
    }
}
