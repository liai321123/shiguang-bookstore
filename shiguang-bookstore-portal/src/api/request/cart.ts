// 购物车（TDD §8.4）
import http from '../http'
import type { CartItemVO } from '@/types'

export const cartApi = {
  getCart(): Promise<CartItemVO[]> {
    return http.get('/user/cart')
  },
  addItem(bookId: string | number, quantity = 1): Promise<CartItemVO[]> {
    return http.post('/user/cart/items', { bookId: String(bookId), quantity })
  },
  updateItem(id: string, payload: { quantity?: number; selected?: boolean }): Promise<CartItemVO[]> {
    return http.put(`/user/cart/items/${id}`, payload)
  },
  removeItem(id: string): Promise<CartItemVO[]> {
    return http.delete(`/user/cart/items/${id}`)
  }
}
