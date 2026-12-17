import { ROUTES } from '@/config'
import { MOCK_PROFESSOR } from '@/mocks/schoolData'
import type { ProfessorProps } from '@/types/professor'
import { useFetchData } from './useFetchData'

const normalizeProfessor = (raw: unknown): ProfessorProps | null =>
    (raw as ProfessorProps) || null
const getMockProfessor = (): ProfessorProps => MOCK_PROFESSOR

export function useProfessor() {
    const { data, loading, error, refetch } =
        useFetchData<ProfessorProps | null>({
            url: ROUTES.PROFESSORS,
            initialData: null,
            errorMessage:
                'Não foi possível carregar as informações do professor.',
            getMockData: getMockProfessor,
            normalizePayload: normalizeProfessor,
        })

    return { data, loading, error, refetch }
}
