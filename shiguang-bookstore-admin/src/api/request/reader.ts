import http from '@/api/http'
import type { UserVO, PageQuery, PageResult } from '@/types'

export interface ReaderQuery extends PageQuery {
  keyword?: string
  status?: string
}

// 读者（用户）接口（前缀 /api/admin/users）
export const readerApi = {
  list(query: ReaderQuery): Promise<PageResult<UserVO>> {
    return http.get<PageResult<UserVO>>('/api/admin/users', query)
  },
  detail(id: string): Promise<UserVO> {
    return http.get<UserVO>(`/api/admin/users/${id}`)
  },
  updateStatus(id: string, status: string): Promise<void> {
    return http.patch<void>(`/api/admin/users/${id}/status`, { status })
  }
}
