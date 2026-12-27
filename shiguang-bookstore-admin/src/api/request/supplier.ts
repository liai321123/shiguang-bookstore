import http from '@/api/http'
import type { SupplierVO, PageQuery, PageResult } from '@/types'

export interface SupplierQuery extends PageQuery {
  keyword?: string
}

export interface SupplierSavePayload {
  name: string
  contact: string
  phone: string
  address: string
  remark: string
}

// 供应商接口（前缀 /api/admin/suppliers）
export const supplierApi = {
  list(query: SupplierQuery): Promise<PageResult<SupplierVO>> {
    return http.get<PageResult<SupplierVO>>('/api/admin/suppliers', query)
  },
  create(data: SupplierSavePayload): Promise<SupplierVO> {
    return http.post<SupplierVO>('/api/admin/suppliers', data)
  },
  update(id: string, data: SupplierSavePayload): Promise<SupplierVO> {
    return http.put<SupplierVO>(`/api/admin/suppliers/${id}`, data)
  },
  remove(id: string): Promise<void> {
    return http.delete<void>(`/api/admin/suppliers/${id}`)
  }
}
