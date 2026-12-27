// 评论（TDD §8：POST /api/books/{id}/reviews，先入 PENDING 审核）
import http from '../http'
import type { ReviewCreateDTO } from '@/types'

export const reviewApi = {
  addReview(bookId: string | number, data: ReviewCreateDTO): Promise<{ pending: boolean; message?: string }> {
    return http.post(`/books/${bookId}/reviews`, data)
  }
}
