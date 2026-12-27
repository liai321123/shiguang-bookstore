// axios 实例 + 拦截器
// 响应拦截器解包 { code, message, data }；code===0 返回 data；401 触发跳转登录
// 注意：拦截器中引用 user store 与 router 会循环依赖，此处采用 lazy 动态 import

import axios, { AxiosError } from 'axios'
import type {
  ApiResponse,
  PageResult,
  PageQuery
} from '@/types'
import { ElMessage } from 'element-plus'

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
})

// 请求拦截：注入 token
http.interceptors.request.use((config) => {
  const token = readToken()
  if (token) {
    config.headers = config.headers ?? {}
    config.headers.Authorization = 'Bearer ' + token
  }
  return config
})

// 响应拦截：解包 ApiResponse
http.interceptors.response.use(
  (response) => {
    const body = response.data as ApiResponse
    // 非业务响应（如下载）直接放行
    if (body === null || typeof body !== 'object' || typeof body.code !== 'number') {
      return response
    }
    const { code, message, data } = body
    if (code === 0) {
      return data as never
    }
    // 401 → 清登录态并跳转登录
    if (code === 401) {
      handleUnauthorized()
      return Promise.reject(new Error(message || '登录已过期'))
    }
    // 其余业务错误
    ElMessage.error(message || '请求失败')
    return Promise.reject(new Error(message || '请求失败'))
  },
  (err: AxiosError<ApiResponse>) => {
    // HTTP 层错误
    const status = err.response?.status
    if (status === 401) {
      handleUnauthorized()
      return Promise.reject(new Error('登录已过期'))
    }
    const msg = err.response?.data?.message || err.message || '网络异常'
    ElMessage.error(msg)
    return Promise.reject(err)
  }
)

// 读取 token（避免直接依赖 store）
function readToken(): string | null {
  return localStorage.getItem('sg_token')
}

// 401 处理：清登录态 + 跳转登录（携带 redirect）
async function handleUnauthorized(): Promise<void> {
  // 动态 import 避免循环依赖
  const { useUserStore } = await import('@/stores/user')
  const { default: router } = await import('@/router')
  try {
    const store = useUserStore()
    store.clearAuth()
  } catch {
    // pinia 尚未安装时忽略
  }
  const redirect = location.pathname + location.search
  router
    .replace({
      path: '/auth/login',
      query: { redirect: encodeURIComponent(redirect) }
    })
    .catch(() => {
      location.href = '/auth/login?redirect=' + encodeURIComponent(redirect)
    })
}

// 分页辅助类型导出
export type { PageQuery, PageResult }

export default http
