import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@/config'
import api from '@/services/api'
import {
    createFakeGroupPerformanceReport,
    createFakeStudentAcademicReport,
    createFakeStudentAttentionItem,
} from '@/testing/factories'
import {
    useGroupPerformanceReport,
    useStudentAcademicReport,
    useStudentsNeedingAttention,
} from './useAcademicReports'

vi.mock('@/services/api', () => ({
    default: {
        get: vi.fn(),
    },
}))

describe('useAcademicReports hooks', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('busca relatório de desempenho por turma', async () => {
        const report = createFakeGroupPerformanceReport()
        vi.mocked(api.get).mockResolvedValueOnce({ data: report })

        const { result } = renderHook(() => useGroupPerformanceReport(4))

        await waitFor(() => {
            expect(result.current.loading).toBe(false)
        })

        expect(api.get).toHaveBeenCalledWith(
            ROUTES.GROUP_PERFORMANCE_REPORT.replace('{id}', '4'),
        )
        expect(result.current.data).toEqual(report)
    })

    it('busca lista de alunos que precisam de atenção', async () => {
        const items = [createFakeStudentAttentionItem()]
        vi.mocked(api.get).mockResolvedValueOnce({ data: items })

        const { result } = renderHook(() => useStudentsNeedingAttention())

        await waitFor(() => {
            expect(result.current.loading).toBe(false)
        })

        expect(api.get).toHaveBeenCalledWith(ROUTES.STUDENTS_NEEDING_ATTENTION)
        expect(result.current.data).toEqual(items)
    })

    it('busca histórico acadêmico de um estudante específico', async () => {
        const report = createFakeStudentAcademicReport({ student_id: 9 })
        vi.mocked(api.get).mockResolvedValueOnce({ data: report })

        const { result } = renderHook(() => useStudentAcademicReport(9))

        await waitFor(() => {
            expect(result.current.loading).toBe(false)
        })

        expect(api.get).toHaveBeenCalledWith(
            ROUTES.STUDENT_ACADEMIC_REPORT.replace('{id}', '9'),
        )
        expect(result.current.data).toEqual(report)
    })

    it('não faz chamadas quando IDs são nulos', async () => {
        const { result: groupResult } = renderHook(() =>
            useGroupPerformanceReport(null),
        )
        const { result: studentResult } = renderHook(() =>
            useStudentAcademicReport(null),
        )

        await waitFor(() => {
            expect(groupResult.current.loading).toBe(false)
            expect(studentResult.current.loading).toBe(false)
        })

        expect(api.get).not.toHaveBeenCalled()
    })
})
