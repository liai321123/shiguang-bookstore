import http from '@/api/http'
import type { UserVO } from '@/types'

export interface LoginPayload {
  username: string
  password: string
}

export interface LoginResult {
  token: string
  profile: UserVO
}

// 鉴权相关接口（前缀 /api/auth、/api/user）
export const authApi = {
  login(data: LoginPayload): Promise<LoginResult> {
    return http.post<LoginResult>('/api/auth/login', data)
  },
  logout(): Promise<void> {
    return http.post<void>('/api/auth/logout', {})
  },
  getProfile(): Promise<UserVO> {
    return http.get<UserVO>('/api/user/profile')
  }
}
