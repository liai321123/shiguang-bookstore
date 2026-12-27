import http from '@/api/http'
import type { BookVO, PageQuery, PageResult } from '@/types'

export interface StockQuery extends PageQuery {
  keyword?: string
  categoryId?: string
  warning?: boolean
}

export interface StockAdjustPayload {
  bookId: string
  type: string
  quantity: number
  remark: string
}

// 库存与预警接口（前缀 /api/admin/inventory）
export const inventoryApi = {
  stockList(query: StockQuery): Promise<PageResult<BookVO>> {
    return http.get<PageResult<BookVO>>('/api/admin/inventory/stock', query)
  },
  warningList(query: StockQuery): Promise<PageResult<BookVO>> {
    return http.get<PageResult<BookVO>>('/api/admin/inventory/warning', query)
  },
  adjust(data: StockAdjustPayload): Promise<void> {
    return http.post<void>('/api/admin/inventory/adjust', data)
  }
}
