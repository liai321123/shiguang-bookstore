import http from '@/api/http'
import type { HealthReportVO } from '@/types'

// 健康度报告接口（M3，前缀 /api/admin/health）
export const healthApi = {
  latest(): Promise<HealthReportVO> {
    return http.get<HealthReportVO>('/api/admin/health/latest')
  },
  detail(id: string): Promise<HealthReportVO> {
    return http.get<HealthReportVO>(`/api/admin/health/${id}`)
  }
}
