import { ROUTES } from '@/config'
import { MOCK_RESOURCE_LOANS, MOCK_RESOURCES } from '@/mocks/schoolData'
import type { ResourceLoanProps, ResourceProps } from '@/types/resources'
import { useFetchData } from './useFetchData'

const EMPTY_RESOURCES: ResourceProps[] = []
const EMPTY_LOANS: ResourceLoanProps[] = []
const getMockResources = (): ResourceProps[] => MOCK_RESOURCES
const getMockResourceLoans = (): ResourceLoanProps[] => MOCK_RESOURCE_LOANS

export function useResources(enabled = true) {
    const {
        data: resources,
        loading,
        error,
        refetch: refetchResources,
    } = useFetchData<ResourceProps[]>({
        url: ROUTES.RESOURCES,
        initialData: EMPTY_RESOURCES,
        errorMessage: 'Não foi possível carregar os recursos.',
        enabled,
        getMockData: getMockResources,
    })

    return { resources, loading, error, refetchResources }
}

export function useResourceLoans() {
    const {
        data: resourceLoans,
        loading,
        error,
        refetch: refetchResourceLoans,
    } = useFetchData<ResourceLoanProps[]>({
        url: ROUTES.RESOURCE_LOANS,
        initialData: EMPTY_LOANS,
        errorMessage: 'Não foi possível carregar os empréstimos de recursos.',
        getMockData: getMockResourceLoans,
    })

    return {
        resourceLoans,
        loading,
        error,
        refetchResourceLoans,
    }
}
