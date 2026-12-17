import { ROUTES } from '@/config'
import { MOCK_STUDENT } from '@/mocks/schoolData'
import type { StudentProps } from '@/types/student'
import { useFetchData } from './useFetchData'

const normalizeStudent = (raw: unknown): StudentProps | null =>
    (raw as StudentProps) || null
const getMockStudent = (): StudentProps => MOCK_STUDENT

export function useStudent() {
    const { data, loading, error, refetch } = useFetchData<StudentProps | null>(
        {
            url: ROUTES.STUDENTS,
            initialData: null,
            errorMessage:
                'Não foi possível carregar as informações do estudante.',
            getMockData: getMockStudent,
            normalizePayload: normalizeStudent,
        },
    )

    return { data, loading, error, refetch }
}
