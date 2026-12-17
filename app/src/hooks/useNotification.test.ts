import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@/config'
import api from '@/services/api'
import { FakeNotification } from '@/types/notification'
import { useNotification } from './useNotification'

vi.mock('@/services/api', () => ({
    default: {
        get: vi.fn(),
        post: vi.fn(),
    },
}))

describe('useNotification', () => {
    const originalEnv = process.env.NODE_ENV

    beforeEach(() => {
        vi.clearAllMocks()
        process.env.NODE_ENV = 'production'
    })

    afterEach(() => {
        process.env.NODE_ENV = originalEnv
    })

    it('fetches notifications successfully', async () => {
        const mockList = [{ ...FakeNotification, id: 1, read: false }]
        vi.mocked(api.get).mockResolvedValueOnce({ data: mockList })

        const { result } = renderHook(() => useNotification())
        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual(mockList)
        expect(result.current.error).toBeNull()
        expect(api.get).toHaveBeenCalledWith(ROUTES.NOTIFICATIONS)
    })

    it('sets error message on API failure in production', async () => {
        vi.mocked(api.get).mockRejectedValueOnce(new Error('Network error'))

        const { result } = renderHook(() => useNotification())
        await waitFor(() => expect(result.current.loading).toBe(false))

        expect(result.current.data).toEqual([])
        expect(result.current.error).toBe(
            'Não foi possível carregar as notificações.',
        )
    })

    it('marks a notification as read and refetches', async () => {
        const unread = [{ ...FakeNotification, id: 7, read: false }]
        const read = [{ ...FakeNotification, id: 7, read: true }]
        vi.mocked(api.get)
            .mockResolvedValueOnce({ data: unread })
            .mockResolvedValueOnce({ data: read })
        vi.mocked(api.post).mockResolvedValueOnce({ data: {} })

        const { result } = renderHook(() => useNotification())
        await waitFor(() => expect(result.current.data).toEqual(unread))

        await result.current.markAsRead(7)

        expect(api.post).toHaveBeenCalledWith(
            ROUTES.NOTIFICATIONS_MARK_READ.replace('{id}', '7'),
        )
        await waitFor(() => expect(result.current.data).toEqual(read))
    })

    it('marks all notifications as read and refetches', async () => {
        const unread = [{ ...FakeNotification, id: 1, read: false }]
        const allRead = [{ ...FakeNotification, id: 1, read: true }]
        vi.mocked(api.get)
            .mockResolvedValueOnce({ data: unread })
            .mockResolvedValueOnce({ data: allRead })
        vi.mocked(api.post).mockResolvedValueOnce({ data: {} })

        const { result } = renderHook(() => useNotification())
        await waitFor(() => expect(result.current.data).toEqual(unread))

        await result.current.markAllAsRead()

        expect(api.post).toHaveBeenCalledWith(
            ROUTES.NOTIFICATIONS_MARK_ALL_READ,
        )
        await waitFor(() => expect(result.current.data).toEqual(allRead))
    })
})
