import http from '@/api/http'
import type { PurchaseVO, PageQuery, PageResult } from '@/types'

export interface PurchaseQuery extends PageQuery {
  status?: string
  supplierId?: string
}

export interface PurchaseSavePayload {
  supplierId: string
  bookId: string
  quantity: number
  unitPrice: number
  type: string
}

// 采购单接口（前缀 /api/admin/purchases）
export const purchaseApi = {
  list(query: PurchaseQuery): Promise<PageResult<PurchaseVO>> {
    return http.get<PageResult<PurchaseVO>>('/api/admin/purchases', query)
  },
  create(data: PurchaseSavePayload): Promise<PurchaseVO> {
    return http.post<PurchaseVO>('/api/admin/purchases', data)
  },
  detail(id: string): Promise<PurchaseVO> {
    return http.get<PurchaseVO>(`/api/admin/purchases/${id}`)
  }
}
