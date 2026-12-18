import { ROUTES } from '@/config'
import { MOCK_AGENDA } from '@/mocks/schoolData'
import type { AgendaItemProps } from '@/types/agendaItem'
import { useFetchData } from './useFetchData'

const EMPTY_AGENDA: AgendaItemProps[] = []
const normalizeArray = (raw: unknown): AgendaItemProps[] =>
    Array.isArray(raw) ? raw : []
const getMockAgenda = (): AgendaItemProps[] => MOCK_AGENDA

export function useAgenda(enabled = true) {
    const { data, loading, error, refetch } = useFetchData<AgendaItemProps[]>({
        url: ROUTES.AGENDA,
        initialData: EMPTY_AGENDA,
        errorMessage: 'Não foi possível carregar a agenda.',
        enabled,
        getMockData: getMockAgenda,
        normalizePayload: normalizeArray,
    })

    return { data, loading, error, refetch }
}
