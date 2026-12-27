// 订单（TDD §8.4）
import http from '../http'
import type {
  OrderVO,
  OrderStatus,
  OrderCreateDTO,
  OrderCreateResult,
  PageResult
} from '@/types'

export const orderApi = {
  create(data: OrderCreateDTO): Promise<OrderCreateResult> {
    return http.post('/user/orders', data)
  },
  pay(id: string, method = 'MOCK'): Promise<OrderVO> {
    return http.post(`/user/orders/${id}/pay`, { method })
  },
  cancel(id: string): Promise<OrderVO> {
    return http.post(`/user/orders/${id}/cancel`)
  },
  confirm(id: string): Promise<OrderVO> {
    return http.post(`/user/orders/${id}/confirm`)
  },
  getOrders(params: { status?: OrderStatus | ''; page?: number; pageSize?: number }): Promise<PageResult<OrderVO>> {
    return http.get('/user/orders', { params })
  },
  getOrderDetail(id: string): Promise<OrderVO> {
    return http.get(`/user/orders/${id}`)
  }
}
