import http from '@/api/http'
import type { ReviewVO, PageQuery, PageResult } from '@/types'

export interface ReviewQuery extends PageQuery {
  status?: string
  bookId?: string
}

// 评论审核接口（前缀 /api/admin/reviews）
export const reviewApi = {
  list(query: ReviewQuery): Promise<PageResult<ReviewVO>> {
    return http.get<PageResult<ReviewVO>>('/api/admin/reviews', query)
  },
  approve(id: string): Promise<void> {
    return http.post<void>(`/api/admin/reviews/${id}/approve`, {})
  },
  reject(id: string, reason: string): Promise<void> {
    return http.post<void>(`/api/admin/reviews/${id}/reject`, { reason })
  }
}
