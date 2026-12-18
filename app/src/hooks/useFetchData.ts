import { useCallback, useEffect, useRef, useState } from 'react'
import { isMockModeEnabled } from '@/mocks/config'
import api from '@/services/api'

interface UseFetchDataOptions<T> {
    url: string
    initialData: T
    errorMessage: string
    enabled?: boolean
    getMockData?: () => T
    isEmpty?: (payload: T | null | undefined) => boolean
    normalizePayload?: (raw: unknown) => T
}

const defaultIsEmpty = <T>(payload: T | null | undefined) =>
    !payload || (Array.isArray(payload) && payload.length === 0)

const defaultNormalizePayload = <T>(raw: unknown): T => raw as T

export function isAbortError(err: unknown): boolean {
    if (!err || typeof err !== 'object') return false
    const candidate = err as { name?: string; code?: string }
    return (
        candidate.name === 'AbortError' ||
        candidate.name === 'CanceledError' ||
        candidate.code === 'ERR_CANCELED'
    )
}

export function useFetchData<T>({
    url,
    initialData,
    errorMessage,
    enabled = true,
    getMockData,
    isEmpty = defaultIsEmpty,
    normalizePayload = defaultNormalizePayload,
}: UseFetchDataOptions<T>) {
    const [data, setData] = useState<T>(initialData)
    const [loading, setLoading] = useState(enabled)
    const [error, setError] = useState<string | null>(null)

    const initialDataRef = useRef(initialData)
    const getMockDataRef = useRef(getMockData)
    const isEmptyRef = useRef(isEmpty)
    const normalizePayloadRef = useRef(normalizePayload)

    initialDataRef.current = initialData
    getMockDataRef.current = getMockData
    isEmptyRef.current = isEmpty
    normalizePayloadRef.current = normalizePayload

    const fetchData = useCallback(
        async (signal?: AbortSignal) => {
            if (!enabled) {
                setLoading(false)
                return
            }

            setLoading(true)
            setError(null)

            try {
                const response = await api.get<T>(
                    url,
                    signal ? { signal } : undefined,
                )
                let payload = normalizePayloadRef.current(response.data)

                if (
                    isMockModeEnabled() &&
                    getMockDataRef.current &&
                    isEmptyRef.current(payload)
                ) {
                    payload = getMockDataRef.current()
                }

                if (!signal?.aborted) {
                    setData(payload)
                }
            } catch (err) {
                if (signal?.aborted || isAbortError(err)) {
                    return
                }
                if (isMockModeEnabled() && getMockDataRef.current) {
                    setData(getMockDataRef.current())
                    setError(null)
                } else {
                    setData(initialDataRef.current)
                    setError(errorMessage)
                }
            } finally {
                if (!signal?.aborted) {
                    setLoading(false)
                }
            }
        },
        [url, errorMessage, enabled],
    )

    useEffect(() => {
        const controller = new AbortController()
        void fetchData(controller.signal)
        return () => controller.abort()
    }, [fetchData])

    const refetch = useCallback(() => fetchData(), [fetchData])

    return { data, setData, loading, error, setError, refetch }
}
