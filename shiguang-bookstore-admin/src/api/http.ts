import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import type { ApiResponse } from '@/types'

// axios 实例：baseURL 取自环境变量（开发期走 /api 经 Vite proxy 转发到 8080）
const instance: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000
})

// 请求拦截器：注入 Authorization: Bearer <token>（lazy 调用 store，pinia 已 install）
instance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const userStore = useUserStore()
  if (userStore.token) {
    config.headers.Authorization = `Bearer ${userStore.token}`
  }
  return config
})

// 响应拦截器：解包 { code, message, data }
instance.interceptors.response.use(
  (response) => {
    // blob 请求（文件下载）直接放行完整 response：download() 需要读响应头拿文件名
    if (response.config.responseType === 'blob') {
      return response
    }
    const body = response.data as ApiResponse<unknown>
    // 非标准结构（如文件流、纯文本）直接返回
    if (body === null || typeof body !== 'object' || body.code === undefined) {
      return response.data
    }
    const { code, message, data } = body
    if (code === 0) {
      return data
    }
    // 401：清登录态并跳登录
    if (code === 401) {
      const userStore = useUserStore()
      userStore.logout()
      ElMessage.error(message || '登录已过期，请重新登录')
      // 动态 import router，规避循环依赖
      void import('@/router').then((m) => m.default.replace('/login'))
      return Promise.reject(new Error(message || '未登录'))
    }
    // 403：无权限
    if (code === 403) {
      ElMessage.error('无权限访问')
      return Promise.reject(new Error('无权限访问'))
    }
    // 其余业务错误
    ElMessage.error(message || '请求失败')
    return Promise.reject(new Error(message || '请求失败'))
  },
  (error) => {
    const status: number | undefined = error?.response?.status
    const bodyMsg: string | undefined = error?.response?.data?.message

    // 401：token 缺失/过期/无效（后端拦截器返回 HTTP 401 + {code,message} JSON）
    // → 清登录态并跳登录，与成功分支的 body.code===401 处理保持一致
    if (status === 401) {
      const userStore = useUserStore()
      userStore.logout()
      ElMessage.error(bodyMsg || '登录已过期，请重新登录')
      // 动态 import router，规避循环依赖（同上方成功分支）
      void import('@/router').then((m) => m.default.replace('/login'))
      return Promise.reject(new Error(bodyMsg || '未登录'))
    }

    // 403：身份有效但权限不足，不清登录态
    if (status === 403) {
      ElMessage.error(bodyMsg || '无权限访问')
      return Promise.reject(new Error('无权限访问'))
    }

    const msg: string = bodyMsg || error?.message || '网络异常'
    ElMessage.error(msg)
    return Promise.reject(error)
  }
)

// 对外封装：方法返回值已解包为 data，并断言为业务类型 T
const http = {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
    return instance.get(url, { params }) as unknown as Promise<T>
  },
  post<T>(url: string, data?: unknown): Promise<T> {
    return instance.post(url, data) as unknown as Promise<T>
  },
  put<T>(url: string, data?: unknown): Promise<T> {
    return instance.put(url, data) as unknown as Promise<T>
  },
  patch<T>(url: string, data?: unknown): Promise<T> {
    return instance.patch(url, data) as unknown as Promise<T>
  },
  delete<T>(url: string, params?: Record<string, unknown>): Promise<T> {
    return instance.delete(url, { params }) as unknown as Promise<T>
  },

  /**
   * 专用文件下载：响应类型为 Blob，绕过响应拦截器的 JSON 解包逻辑。
   * 返回 { blob, filename }，由调用方触发浏览器下载。
   * filename 从 Content-Disposition 响应头解析；解析失败时用 fallback。
   */
  async download(
    url: string,
    params?: Record<string, unknown>,
    fallbackName = 'download.xlsx'
  ): Promise<{ blob: Blob; filename: string }> {
    // responseType: 'blob' 必须显式声明，否则 axios 默认按 JSON 解析会得到乱码
    const res = await instance.get<Blob>(url, {
      params,
      responseType: 'blob'
    })
    const blob = res.data as Blob

    // 从 Content-Disposition 解析文件名（支持 filename*=UTF-8''xxx 和 filename="xxx" 两种格式）
    const cd = res.headers['content-disposition'] as string | undefined
    let filename = fallbackName
    if (cd) {
      const star = /filename\*\=UTF-8''([^;]+)/i.exec(cd)
      const plain = /filename\=\"?([^\";]+)\"?/i.exec(cd)
      const matched = star?.[1] || plain?.[1]
      if (matched) filename = decodeURIComponent(matched)
    }

    return { blob, filename }
  }
}

export default http
