import { useCallback, useEffect, useState } from 'react'
import { ROUTES } from '@/config'
import { isMockModeEnabled } from '@/mocks/config'
import {
    getMockStudentAcademicReport,
    MOCK_GROUP_PERFORMANCE,
    MOCK_STUDENTS_ATTENTION,
} from '@/mocks/schoolData'
import api from '@/services/api'
import type {
    GroupPerformanceReport,
    StudentAcademicReport,
    StudentAttentionItem,
} from '@/types/academicReport'

export function useGroupPerformanceReport(groupId: number | null) {
    const [data, setData] = useState<GroupPerformanceReport | null>(null)
    const [loading, setLoading] = useState(Boolean(groupId))
    const [error, setError] = useState<string | null>(null)

    const fetchReport = useCallback(async () => {
        if (!groupId) {
            setData(null)
            setLoading(false)
            return
        }

        setLoading(true)
        setError(null)

        try {
            const url = ROUTES.GROUP_PERFORMANCE_REPORT.replace(
                '{id}',
                String(groupId),
            )
            const response = await api.get<GroupPerformanceReport>(url)
            setData(response.data)
        } catch {
            if (isMockModeEnabled()) {
                setData(MOCK_GROUP_PERFORMANCE)
                setError(null)
            } else {
                setData(null)
                setError(
                    'Não foi possível carregar o relatório de desempenho da turma.',
                )
            }
        } finally {
            setLoading(false)
        }
    }, [groupId])

    useEffect(() => {
        void fetchReport()
    }, [fetchReport])

    return {
        data,
        loading,
        error,
        refetch: fetchReport,
    }
}

export function useStudentsNeedingAttention(enabled = true) {
    const [data, setData] = useState<StudentAttentionItem[]>([])
    const [loading, setLoading] = useState(enabled)
    const [error, setError] = useState<string | null>(null)

    const fetchAttention = useCallback(async () => {
        if (!enabled) {
            setLoading(false)
            return
        }

        setLoading(true)
        setError(null)

        try {
            const response = await api.get<StudentAttentionItem[]>(
                ROUTES.STUDENTS_NEEDING_ATTENTION,
            )
            let payload = Array.isArray(response.data) ? response.data : []

            if (isMockModeEnabled() && payload.length === 0) {
                payload = MOCK_STUDENTS_ATTENTION
            }

            setData(payload)
        } catch {
            if (isMockModeEnabled()) {
                setData(MOCK_STUDENTS_ATTENTION)
                setError(null)
            } else {
                setData([])
                setError(
                    'Não foi possível carregar os alertas de atenção pedagógica.',
                )
            }
        } finally {
            setLoading(false)
        }
    }, [enabled])

    useEffect(() => {
        void fetchAttention()
    }, [fetchAttention])

    return {
        data,
        loading,
        error,
        refetch: fetchAttention,
    }
}

export function useStudentAcademicReport(studentId: number | null) {
    const [data, setData] = useState<StudentAcademicReport | null>(null)
    const [loading, setLoading] = useState(Boolean(studentId))
    const [error, setError] = useState<string | null>(null)

    const fetchReport = useCallback(async () => {
        if (!studentId) {
            setData(null)
            setLoading(false)
            return
        }

        setLoading(true)
        setError(null)

        try {
            const url = ROUTES.STUDENT_ACADEMIC_REPORT.replace(
                '{id}',
                String(studentId),
            )
            const response = await api.get<StudentAcademicReport>(url)
            setData(response.data)
        } catch {
            if (isMockModeEnabled()) {
                setData(getMockStudentAcademicReport(studentId))
                setError(null)
            } else {
                setData(null)
                setError(
                    'Não foi possível carregar o histórico acadêmico do aluno.',
                )
            }
        } finally {
            setLoading(false)
        }
    }, [studentId])

    useEffect(() => {
        void fetchReport()
    }, [fetchReport])

    return {
        data,
        loading,
        error,
        refetch: fetchReport,
    }
}
