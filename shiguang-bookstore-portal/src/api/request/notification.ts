// 通知（TDD §8.5）
import http from '../http'
import type { NotificationType, NotificationVO, PageResult } from '@/types'

export const notificationApi = {
  getList(params: { type?: NotificationType; page?: number; pageSize?: number }): Promise<PageResult<NotificationVO>> {
    return http.get('/user/notifications', { params })
  },
  getUnreadCount(): Promise<{ count: number }> {
    return http.get('/user/notifications/unread-count')
  },
  read(id: string): Promise<void> {
    return http.put(`/user/notifications/${id}/read`)
  },
  readAll(): Promise<void> {
    return http.put('/user/notifications/read-all')
  }
}
