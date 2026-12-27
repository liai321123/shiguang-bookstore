// 书单广场与我的书单（TDD §8.5）
import http from '../http'
import type { BookListVO } from '@/types'

export const booklistApi = {
  // 书单广场（公开）
  square(): Promise<BookListVO[]> {
    return http.get('/portal/booklists')
  },
  detail(id: string): Promise<BookListVO> {
    return http.get(`/portal/booklists/${id}`)
  },
  // 收藏公开书单（toggle）
  collect(id: string): Promise<{ collected: boolean }> {
    return http.post(`/portal/booklists/${id}/collect`)
  },
  // 我的书单
  mine(): Promise<BookListVO[]> {
    return http.get('/user/booklists')
  },
  create(data: { name: string; description?: string; isPublic?: boolean }): Promise<BookListVO> {
    return http.post('/user/booklists', data)
  },
  update(id: string, data: Partial<{ name: string; description: string; isPublic: boolean }>): Promise<BookListVO> {
    return http.put(`/user/booklists/${id}`, data)
  },
  remove(id: string): Promise<void> {
    return http.delete(`/user/booklists/${id}`)
  },
  addItem(listId: string, bookId: string | number): Promise<{ added: boolean }> {
    return http.post(`/user/booklists/${listId}/items`, { bookId: String(bookId) })
  },
  removeItem(listId: string, bookId: string): Promise<void> {
    return http.delete(`/user/booklists/${listId}/items/${bookId}`)
  }
}
