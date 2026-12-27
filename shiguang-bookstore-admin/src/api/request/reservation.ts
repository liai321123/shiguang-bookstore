import http from '@/api/http'
import type { ReservationVO, PageQuery, PageResult } from '@/types'

export interface ReservationQuery extends PageQuery {
  status?: string
  type?: string
}

// 预约接口（前缀 /api/admin/reservations）
export const reservationApi = {
  list(query: ReservationQuery): Promise<PageResult<ReservationVO>> {
    return http.get<PageResult<ReservationVO>>('/api/admin/reservations', query)
  },
  fulfill(id: string): Promise<void> {
    return http.post<void>(`/api/admin/reservations/${id}/fulfill`, {})
  },
  cancel(id: string): Promise<void> {
    return http.post<void>(`/api/admin/reservations/${id}/cancel`, {})
  }
}
