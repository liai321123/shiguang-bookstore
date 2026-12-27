import http from '@/api/http'
import type { NotificationVO, PageQuery, PageResult } from '@/types'

export interface NotificationQuery extends PageQuery {
  type?: string
}

export interface NotificationSendPayload {
  title: string
  content: string
  type: string
  userIds: string[]
}

// 通知接口（前缀 /api/admin/notifications）
export const notificationApi = {
  list(query: NotificationQuery): Promise<PageResult<NotificationVO>> {
    return http.get<PageResult<NotificationVO>>('/api/admin/notifications', query)
  },
  send(data: NotificationSendPayload): Promise<void> {
    return http.post<void>('/api/admin/notifications', data)
  }
}
