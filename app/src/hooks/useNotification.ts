import { useCallback, useEffect, useState } from 'react'
import { ROUTES } from '@/config'
import { isMockModeEnabled } from '@/mocks/config'
import { MOCK_NOTIFICATIONS } from '@/mocks/schoolData'
import api from '@/services/api'
import type { NotificationProps } from '@/types/notification'

export function useNotification() {
    const [data, setData] = useState<NotificationProps[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const fetchData = useCallback(async () => {
        setLoading(true)
        setError(null)

        try {
            const response = await api.get<NotificationProps[]>(
                `${ROUTES.NOTIFICATIONS}`,
            )
            let payload = Array.isArray(response.data) ? response.data : []

            if (isMockModeEnabled() && payload.length === 0) {
                payload = MOCK_NOTIFICATIONS
            }

            setData(payload)
        } catch {
            if (isMockModeEnabled()) {
                setData(MOCK_NOTIFICATIONS)
                setError(null)
            } else {
                setData([])
                setError('Não foi possível carregar as notificações.')
            }
        } finally {
            setLoading(false)
        }
    }, [])

    const markAsRead = useCallback(
        async (id: number) => {
            try {
                const url = ROUTES.NOTIFICATIONS_MARK_READ.replace(
                    '{id}',
                    id.toString(),
                )
                await api.post(url)
                await fetchData()
            } catch (err) {
                console.error('Error marking notification as read:', err)
            }
        },
        [fetchData],
    )

    const markAllAsRead = useCallback(async () => {
        try {
            await api.post(ROUTES.NOTIFICATIONS_MARK_ALL_READ)
            await fetchData()
        } catch (err) {
            console.error('Error marking all notifications as read:', err)
        }
    }, [fetchData])

    useEffect(() => {
        void fetchData()
    }, [fetchData])

    return {
        data,
        loading,
        error,
        refetch: fetchData,
        markAsRead,
        markAllAsRead,
    }
}
