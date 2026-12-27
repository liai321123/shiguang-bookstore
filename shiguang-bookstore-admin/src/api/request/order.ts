import http from '@/api/http'
import type { OrderVO, PageQuery, PageResult } from '@/types'

export interface OrderQuery extends PageQuery {
  status?: string
  keyword?: string
}

// 订单接口（前缀 /api/admin/orders）
export const orderApi = {
  list(query: OrderQuery): Promise<PageResult<OrderVO>> {
    return http.get<PageResult<OrderVO>>('/api/admin/orders', query)
  },
  detail(id: string): Promise<OrderVO> {
    return http.get<OrderVO>(`/api/admin/orders/${id}`)
  },
  updateStatus(id: string, status: string): Promise<void> {
    return http.patch<void>(`/api/admin/orders/${id}/status`, { status })
  },
  close(id: string): Promise<void> {
    return http.post<void>(`/api/admin/orders/${id}/close`, {})
  }
}
