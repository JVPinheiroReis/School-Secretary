import { useCallback, useEffect, useState } from 'react'
import { ROUTES } from '@/config'
import { isMockModeEnabled } from '@/mocks/config'
import { MOCK_STUDENTS } from '@/mocks/schoolData'
import api from '@/services/api'
import type { StudentProps } from '@/types/student'

export function useStudents(enabled = true) {
    const [data, setData] = useState<StudentProps[]>([])
    const [loading, setLoading] = useState(enabled)
    const [error, setError] = useState<string | null>(null)

    const fetchStudents = useCallback(async () => {
        if (!enabled) {
            setLoading(false)
            return
        }

        setLoading(true)
        setError(null)

        try {
            const response = await api.get<StudentProps[]>(ROUTES.STUDENTS)
            let payload = Array.isArray(response.data) ? response.data : []

            if (isMockModeEnabled() && payload.length === 0) {
                payload = MOCK_STUDENTS
            }

            setData(payload)
        } catch {
            if (isMockModeEnabled()) {
                setData(MOCK_STUDENTS)
                setError(null)
            } else {
                setData([])
                setError('Não foi possível carregar a lista de alunos.')
            }
        } finally {
            setLoading(false)
        }
    }, [enabled])

    useEffect(() => {
        void fetchStudents()
    }, [fetchStudents])

    return {
        data,
        loading,
        error,
        refetch: fetchStudents,
    }
}
