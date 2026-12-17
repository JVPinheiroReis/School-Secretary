import { useCallback, useEffect, useState } from 'react'
import { ROUTES } from '@/config'
import { isMockModeEnabled } from '@/mocks/config'
import { MOCK_SUBJECTS } from '@/mocks/schoolData'
import api from '@/services/api'
import type { SubjectProps } from '@/types/subject'

export function useSubjects() {
    const [data, setData] = useState<SubjectProps[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const fetchSubjects = useCallback(async () => {
        setLoading(true)
        setError(null)

        try {
            const response = await api.get<SubjectProps[]>(ROUTES.SUBJECTS)
            let payload = Array.isArray(response.data) ? response.data : []

            if (isMockModeEnabled() && payload.length === 0) {
                payload = MOCK_SUBJECTS
            }

            setData(payload)
        } catch {
            if (isMockModeEnabled()) {
                setData(MOCK_SUBJECTS)
                setError(null)
            } else {
                setData([])
                setError('Não foi possível carregar as disciplinas.')
            }
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        void fetchSubjects()
    }, [fetchSubjects])

    return {
        data,
        loading,
        error,
        refetch: fetchSubjects,
    }
}
