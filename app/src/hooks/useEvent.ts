import { ROUTES } from '@/config'
import { MOCK_EVENTS } from '@/mocks/schoolData'
import type { EventProps } from '@/types/event'
import { useFetchData } from './useFetchData'

const EMPTY_EVENTS: EventProps[] = []
const normalizeArray = (raw: unknown): EventProps[] =>
    Array.isArray(raw) ? raw : []
const getMockEvents = (): EventProps[] => MOCK_EVENTS

export function useEvent(enabled = true) {
    const { data, loading, error, refetch } = useFetchData<EventProps[]>({
        url: ROUTES.EVENTS,
        initialData: EMPTY_EVENTS,
        errorMessage: 'Não foi possível carregar os eventos.',
        enabled,
        getMockData: getMockEvents,
        normalizePayload: normalizeArray,
    })

    return { data, loading, error, refetch }
}
