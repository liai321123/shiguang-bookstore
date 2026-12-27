import http from '@/api/http'
import type { CategoryVO } from '@/types'

export interface CategorySavePayload {
  name: string
  parentId: string
  sort: number
}

/** 编辑分类：仅重命名/同级排序；调整父节点必须走 move（后端做防成环校验）。
 * id 同时携带于 body 与 path：path 是 REST 语义上的唯一标识，body 里的 id 供后端 @RequestBody 直接绑定 */
export interface CategoryUpdatePayload {
  id?: string
  name?: string
  sort?: number
}

/** 拖拽移动：将分类挂到 parentId（新父分类）之下；sort 为新兄弟位序（可省略）。
 * 字段名必须叫 parentId —— 后端 @RequestBody Category 按实体字段绑定，
 * 叫 targetParentId 会被 Jackson 静默丢弃导致移动无效。
 * id 同时携带于 body 与 path：path 是 REST 语义上的唯一标识，body 里的 id 供后端直接绑定 */
export interface CategoryMovePayload {
  id?: string
  parentId: string
  sort?: number
}

// 分类接口（前缀 /api/admin/categories）
export const categoryApi = {
  tree(): Promise<CategoryVO[]> {
    return http.get<CategoryVO[]>('/api/admin/categories/tree')
  },
  create(data: CategorySavePayload): Promise<CategoryVO> {
    return http.post<CategoryVO>('/api/admin/categories', data)
  },
  update(id: string, data: CategoryUpdatePayload): Promise<CategoryVO> {
    return http.put<CategoryVO>(`/api/admin/categories/${id}`, data)
  },
  move(id: string, data: CategoryMovePayload): Promise<void> {
    return http.put<void>(`/api/admin/categories/${id}/move`, data)
  },
  remove(id: string): Promise<void> {
    return http.delete<void>(`/api/admin/categories/${id}`)
  }
}
