import { ROUTES } from '@/config'
import { MOCK_GROUPS } from '@/mocks/schoolData'
import type { GroupProps } from '@/types/group'
import { useFetchData } from './useFetchData'

const EMPTY_GROUPS: GroupProps[] = []
const getMockGroups = (): GroupProps[] => MOCK_GROUPS

export function useGroups() {
    const {
        data: groups,
        loading,
        error,
        refetch: refetchGroups,
    } = useFetchData<GroupProps[]>({
        url: ROUTES.GROUPS,
        initialData: EMPTY_GROUPS,
        errorMessage: 'Não foi possível carregar as turmas.',
        getMockData: getMockGroups,
    })

    return { groups, loading, error, refetchGroups }
}
