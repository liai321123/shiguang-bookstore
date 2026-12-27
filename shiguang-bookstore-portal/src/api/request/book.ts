// 分类 / 图书检索 / 详情 / 搜索联想（TDD §8.2）
import http from '../http'
import type {
  BookDetailVO,
  BookQueryParams,
  CategoryVO,
  PageResult,
  BookVO,
  ReviewVO,
  SuggestResult
} from '@/types'

export const bookApi = {
  // 分类树
  getCategories(): Promise<CategoryVO[]> {
    return http.get('/portal/categories')
  },
  // 图书分页检索
  searchBooks(params: BookQueryParams): Promise<PageResult<BookVO>> {
    return http.get('/portal/books', { params })
  },
  // 图书详情（含 similarBooks）
  getBookDetail(id: string | number): Promise<BookDetailVO> {
    return http.get(`/portal/books/${id}`)
  },
  // 搜索联想
  suggest(q: string, limit = 8): Promise<SuggestResult> {
    return http.get('/portal/search/suggest', { params: { q, limit } })
  },
  // 图书评论（分页，只含 APPROVED）
  getBookReviews(
    id: string | number,
    page = 1,
    pageSize = 10
  ): Promise<PageResult<ReviewVO>> {
    return http.get(`/portal/books/${id}/reviews`, { params: { page, pageSize } })
  }
}
