import http from '@/api/http'
import type { BannerVO, PageQuery, PageResult } from '@/types'

export interface BannerQuery extends PageQuery {
  status?: string
}

export interface BannerSavePayload {
  title: string
  imageUrl: string
  linkUrl: string
  sort: number
  status: string
}

// 运营位 Banner 接口（M2，前缀 /api/admin/banners）
export const bannerApi = {
  list(query: BannerQuery): Promise<PageResult<BannerVO>> {
    return http.get<PageResult<BannerVO>>('/api/admin/banners', query)
  },
  create(data: BannerSavePayload): Promise<BannerVO> {
    return http.post<BannerVO>('/api/admin/banners', data)
  },
  update(id: string, data: BannerSavePayload): Promise<BannerVO> {
    return http.put<BannerVO>(`/api/admin/banners/${id}`, data)
  },
  remove(id: string): Promise<void> {
    return http.delete<void>(`/api/admin/banners/${id}`)
  }
}
