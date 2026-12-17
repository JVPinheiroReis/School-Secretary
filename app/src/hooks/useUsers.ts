import { useCallback, useEffect, useState } from 'react'
import { ROUTES } from '@/config'
import api from '@/services/api'
import type { UserPostProps, UserProps } from '@/types/user'

export function useUsers(enabled = true) {
    const [data, setData] = useState<UserProps[]>([])
    const [loading, setLoading] = useState(enabled)
    const [error, setError] = useState<string | null>(null)

    const fetchUsers = useCallback(async () => {
        if (!enabled) {
            setLoading(false)
            return
        }

        setLoading(true)
        setError(null)
        try {
            const response = await api.get<UserProps[]>(ROUTES.USERS)
            setData(Array.isArray(response.data) ? response.data : [])
        } catch {
            setData([])
            setError('Não foi possível carregar os usuários.')
        } finally {
            setLoading(false)
        }
    }, [enabled])

    const createUser = useCallback(async (payload: UserPostProps) => {
        const response = await api.post<UserProps>(ROUTES.USERS, payload)
        setData((prev) => [response.data, ...prev])
        return response.data
    }, [])

    const updateUser = useCallback(
        async (id: number, payload: Partial<UserPostProps>) => {
            const response = await api.patch<UserProps>(
                `${ROUTES.USERS}${id}/`,
                payload,
            )
            setData((prev) =>
                prev.map((item) => (item.id === id ? response.data : item)),
            )
            return response.data
        },
        [],
    )

    const deleteUser = useCallback(async (id: number) => {
        await api.delete(`${ROUTES.USERS}${id}/`)
        setData((prev) => prev.filter((item) => item.id !== id))
    }, [])

    useEffect(() => {
        void fetchUsers()
    }, [fetchUsers])

    return {
        data,
        loading,
        error,
        refetch: fetchUsers,
        createUser,
        updateUser,
        deleteUser,
    }
}
