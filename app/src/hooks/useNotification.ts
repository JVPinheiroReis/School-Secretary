import { useCallback, useEffect, useState } from 'react'
import { ROUTES } from '@/config'
import { isAbortError } from '@/hooks/useFetchData'
import { isMockModeEnabled } from '@/mocks/config'
import { MOCK_NOTIFICATIONS } from '@/mocks/schoolData'
import api from '@/services/api'
import type { NotificationProps } from '@/types/notification'

export function useNotification(enabled = true) {
    const [data, setData] = useState<NotificationProps[]>([])
    const [loading, setLoading] = useState(enabled)
    const [error, setError] = useState<string | null>(null)

    const fetchData = useCallback(
        async (signal?: AbortSignal) => {
            if (!enabled) {
                setLoading(false)
                return
            }

            setLoading(true)
            setError(null)

            try {
                const response = await api.get<NotificationProps[]>(
                    `${ROUTES.NOTIFICATIONS}`,
                    signal ? { signal } : undefined,
                )
                let payload = Array.isArray(response.data) ? response.data : []

                if (isMockModeEnabled() && payload.length === 0) {
                    payload = MOCK_NOTIFICATIONS
                }

                if (!signal?.aborted) {
                    setData(payload)
                }
            } catch (err) {
                if (signal?.aborted || isAbortError(err)) return
                if (isMockModeEnabled()) {
                    setData(MOCK_NOTIFICATIONS)
                    setError(null)
                } else {
                    setData([])
                    setError('Não foi possível carregar as notificações.')
                }
            } finally {
                if (!signal?.aborted) {
                    setLoading(false)
                }
            }
        },
        [enabled],
    )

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
        const controller = new AbortController()
        void fetchData(controller.signal)
        return () => controller.abort()
    }, [fetchData])

    const refetch = useCallback(() => fetchData(), [fetchData])

    return {
        data,
        loading,
        error,
        refetch,
        markAsRead,
        markAllAsRead,
    }
}
