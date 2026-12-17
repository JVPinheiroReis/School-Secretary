'use client'

import { getCookie } from 'cookies-next'
import type React from 'react'
import {
    createContext,
    type ReactNode,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from 'react'
import { ROUTES } from '@/config'
import { isMockModeEnabled } from '@/mocks/config'
import { MOCK_USER } from '@/mocks/schoolData'
import api from '@/services/api'
import type { UserProps } from '@/types/user'

interface UserContextType {
    user: UserProps | null
    loading: boolean
    error: string | null
    setUser: (user: UserProps | null) => void
    getUser: (forceRefetch?: boolean) => Promise<UserProps | null>
    refetch: () => void
}

export const UserContext = createContext<UserContextType | undefined>(undefined)

interface UserProviderProps {
    children: ReactNode
}

export const UserProvider: React.FC<UserProviderProps> = ({ children }) => {
    const [user, setUser] = useState<UserProps | null>(null)
    const [loading, setLoading] = useState<boolean>(true)
    const [error, setError] = useState<string | null>(null)
    const userRef = useRef<UserProps | null>(null)
    const loadingRef = useRef<boolean>(true)

    userRef.current = user
    loadingRef.current = loading

    const getUser = useCallback(
        async (forceRefetch: boolean = false): Promise<UserProps | null> => {
            const isTestEnv =
                typeof process !== 'undefined' &&
                process.env.NODE_ENV === 'test'
            const useMocks = isMockModeEnabled()

            if (userRef.current && !forceRefetch && !loadingRef.current) {
                return userRef.current
            }

            try {
                if (!isTestEnv && !useMocks && typeof window !== 'undefined') {
                    const accessToken = getCookie('access')
                    if (!accessToken) {
                        setUser(null)
                        setLoading(false)
                        return null
                    }
                }

                if (!forceRefetch) {
                    setLoading(true)
                }

                const response = await api.get<UserProps>(`${ROUTES.USER_INFO}`)
                const payload = response.data || null

                setError(null)

                if (useMocks && !payload) {
                    setUser(MOCK_USER)
                    return MOCK_USER
                }

                setUser(payload)
                return payload
            } catch (err) {
                console.error('Error fetching user data:', err)
                if (useMocks) {
                    setUser(MOCK_USER)
                    setError(null)
                    return MOCK_USER
                }

                setUser(null)
                setError('Não foi possível carregar as informações do usuário.')
                return null
            } finally {
                setLoading(false)
            }
        },
        [],
    )

    const refetch = useCallback(async () => {
        setLoading(true)
        return getUser(true)
    }, [getUser])

    useEffect(() => {
        const isTestEnv =
            typeof process !== 'undefined' && process.env.NODE_ENV === 'test'

        if (isTestEnv || isMockModeEnabled()) {
            void getUser(false)
        } else if (typeof window !== 'undefined') {
            const accessToken = getCookie('access')
            if (accessToken) {
                void getUser(false)
            } else {
                setUser(null)
                setLoading(false)
            }
        } else {
            void getUser(false)
        }
    }, [getUser])

    useEffect(() => {
        const handleTokenRefresh = () => {
            if (typeof window !== 'undefined') {
                const accessToken = getCookie('access')
                if (accessToken) {
                    void refetch()
                }
            }
        }

        if (typeof window !== 'undefined') {
            window.addEventListener('tokenRefreshed', handleTokenRefresh)
        }

        return () => {
            if (typeof window !== 'undefined') {
                window.removeEventListener('tokenRefreshed', handleTokenRefresh)
            }
        }
    }, [refetch])

    useEffect(() => {
        const handleLoginCompleted = () => {
            if (typeof window !== 'undefined') {
                const accessToken = getCookie('access')
                if (accessToken) {
                    void getUser(true)
                }
            }
        }

        const handleLogoutCompleted = () => {
            setUser(null)
            setLoading(false)
            setError(null)
        }

        if (typeof window !== 'undefined') {
            window.addEventListener('loginCompleted', handleLoginCompleted)
            window.addEventListener('logoutCompleted', handleLogoutCompleted)
        }

        return () => {
            if (typeof window !== 'undefined') {
                window.removeEventListener(
                    'loginCompleted',
                    handleLoginCompleted,
                )
                window.removeEventListener(
                    'logoutCompleted',
                    handleLogoutCompleted,
                )
            }
        }
    }, [getUser])

    const value = {
        user,
        loading,
        error,
        setUser,
        getUser,
        refetch,
    }

    return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

export const useUser = (): UserContextType => {
    const context = useContext(UserContext)
    if (context === undefined) {
        throw new Error('useUser must be used within a UserProvider')
    }
    return context
}
