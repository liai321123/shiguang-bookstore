import http from '@/api/http'
import type { BorrowRecordVO, PageQuery, PageResult } from '@/types'

export interface BorrowQuery extends PageQuery {
  status?: string
  keyword?: string
}

// 借阅接口（前缀 /api/admin/borrows）；动作用子资源，如 return
export const borrowApi = {
  list(query: BorrowQuery): Promise<PageResult<BorrowRecordVO>> {
    return http.get<PageResult<BorrowRecordVO>>('/api/admin/borrows', query)
  },
  overdueList(query: BorrowQuery): Promise<PageResult<BorrowRecordVO>> {
    return http.get<PageResult<BorrowRecordVO>>('/api/admin/borrows/overdue', query)
  },
  detail(id: string): Promise<BorrowRecordVO> {
    return http.get<BorrowRecordVO>(`/api/admin/borrows/${id}`)
  },
  // 动作：归还
  returnBook(id: string): Promise<void> {
    return http.post<void>(`/api/admin/borrows/${id}/return`, {})
  }
}
