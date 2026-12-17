import { useCallback, useEffect, useState } from 'react'
import { ROUTES } from '@/config'
import { isMockModeEnabled } from '@/mocks/config'
import { getMockGroupLessons, MOCK_GROUPS } from '@/mocks/schoolData'
import api from '@/services/api'
import type { DailyLessonsViewProps, GroupProps } from '@/types/group'

export function useGroupLessons(selectedGroup?: number) {
    const [data, setData] = useState<DailyLessonsViewProps[]>([])
    const [groups, setGroups] = useState<GroupProps[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const fetchGroups = useCallback(async () => {
        setLoading(true)
        try {
            const response = await api.get<GroupProps[]>(`${ROUTES.GROUPS}`)
            let payload = Array.isArray(response.data) ? response.data : []

            if (isMockModeEnabled() && payload.length === 0) {
                payload = MOCK_GROUPS
            }

            setGroups(payload)
        } catch {
            if (isMockModeEnabled()) {
                setGroups(MOCK_GROUPS)
                setError(null)
            } else {
                setGroups([])
                setError('Não foi possível carregar as turmas.')
            }
        } finally {
            setLoading(false)
        }
    }, [])

    const fetchLessons = useCallback(async () => {
        if (!selectedGroup) return

        setLoading(true)
        setError(null)

        try {
            const response = await api.get<DailyLessonsViewProps[]>(
                `${ROUTES.GROUPS}${selectedGroup}/get-lessons/`,
            )
            let payload = Array.isArray(response.data) ? response.data : []

            if (isMockModeEnabled() && payload.length === 0) {
                payload = getMockGroupLessons()
            }

            setData(payload)
        } catch {
            if (isMockModeEnabled()) {
                setData(getMockGroupLessons())
                setError(null)
            } else {
                setData([])
                setError('Não foi possível carregar as aulas.')
            }
        } finally {
            setLoading(false)
        }
    }, [selectedGroup])

    useEffect(() => {
        void fetchGroups()
    }, [fetchGroups])

    useEffect(() => {
        if (!selectedGroup) return
        void fetchLessons()
    }, [selectedGroup, fetchLessons])

    return {
        data,
        groups,
        loading,
        error,
        refetchLessons: fetchLessons,
        refetchGroups: fetchGroups,
    }
}
