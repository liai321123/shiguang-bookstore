import http from '@/api/http'
import type { SysConfigVO, PageQuery, PageResult } from '@/types'

export interface SysConfigQuery extends PageQuery {
  keyword?: string
}

export interface SysConfigSavePayload {
  configKey: string
  configValue: string
  remark: string
}

// 系统配置接口（前缀 /api/admin/sysconfig）
export const sysconfigApi = {
  list(query: SysConfigQuery): Promise<PageResult<SysConfigVO>> {
    return http.get<PageResult<SysConfigVO>>('/api/admin/sysconfig', query)
  },
  update(id: string, data: SysConfigSavePayload): Promise<SysConfigVO> {
    return http.put<SysConfigVO>(`/api/admin/sysconfig/${id}`, data)
  }
}
