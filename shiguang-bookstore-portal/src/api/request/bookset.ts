// 书集（TDD §8.6）
import http from '../http'
import type { BookSetVO } from '@/types'

export const booksetApi = {
  list(params?: { mbti?: string; major?: string; stage?: string; goal?: string }): Promise<BookSetVO[]> {
    return http.get('/portal/booksets', { params })
  },
  detail(id: string): Promise<BookSetVO> {
    return http.get(`/portal/booksets/${id}`)
  },
  // 收藏/取消收藏（toggle）
  collect(id: string): Promise<{ collected: boolean }> {
    return http.post(`/user/booksets/${id}/collect`)
  },
  // 一键转为个人书单
  toBooklist(id: string): Promise<{ booklistId: string }> {
    return http.post(`/user/booksets/${id}/to-booklist`)
  }
}
