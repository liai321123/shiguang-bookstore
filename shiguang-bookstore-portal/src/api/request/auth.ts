// 认证与当前登录人（TDD §7.2/7.3 + §16.5：当前登录人走 GET /api/user/profile）
import http from '../http'
import type {
  LoginDTO,
  LoginResult,
  RegisterDTO,
  UserVO,
  ProfileUpdateDTO
} from '@/types'

export const authApi = {
  register(data: RegisterDTO): Promise<{ id: string; username: string }> {
    return http.post('/auth/register', data)
  },
  login(data: LoginDTO): Promise<LoginResult> {
    return http.post('/auth/login', data)
  },
  logout(): Promise<void> {
    return http.post('/auth/logout')
  },
  // §16.5：GET /api/user/profile（不使用 /auth/me）
  getProfile(): Promise<UserVO> {
    return http.get('/user/profile')
  },
  updateProfile(data: ProfileUpdateDTO): Promise<UserVO> {
    return http.put('/user/profile', data)
  }
}
