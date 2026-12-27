// 用户 store：token + profile，登录/登出 actions，token 持久化到 localStorage
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { UserVO } from '@/types'
import { authApi } from '@/api/request/auth'

const TOKEN_KEY = 'sg_token'
const USER_KEY = 'sg_user'

export const useUserStore = defineStore('user', () => {
  const token = ref<string | null>(localStorage.getItem(TOKEN_KEY))
  const profile = ref<UserVO | null>(loadUser())

  const isLoggedIn = computed(() => !!token.value)
  const isAdmin = computed(() => profile.value?.role === 'ADMIN')

  function loadUser(): UserVO | null {
    try {
      const raw = localStorage.getItem(USER_KEY)
      return raw ? (JSON.parse(raw) as UserVO) : null
    } catch {
      return null
    }
  }

  // 登录
  async function login(username: string, password: string): Promise<UserVO> {
    const res = await authApi.login({ username, password })
    setAuth(res.token, res.user)
    return res.user
  }

  // 注册
  async function register(payload: {
    username: string
    password: string
    nickname?: string
    phone?: string
  }): Promise<void> {
    await authApi.register(payload)
  }

  // 退出（调用后端失效接口，失败也清本地态）
  async function logout(): Promise<void> {
    try {
      if (token.value) await authApi.logout()
    } catch {
      // 忽略网络错误
    }
    clearAuth()
  }

  // 拉取当前登录人（GET /api/user/profile）
  async function fetchProfile(): Promise<UserVO> {
    const u = await authApi.getProfile()
    updateProfile(u)
    return u
  }

  // 写入登录态
  function setAuth(t: string, u: UserVO): void {
    token.value = t
    profile.value = u
    localStorage.setItem(TOKEN_KEY, t)
    localStorage.setItem(USER_KEY, JSON.stringify(u))
  }

  // 清除登录态
  function clearAuth(): void {
    token.value = null
    profile.value = null
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  }

  // 更新用户资料
  function updateProfile(u: UserVO): void {
    profile.value = u
    localStorage.setItem(USER_KEY, JSON.stringify(u))
  }

  return {
    token,
    profile,
    isLoggedIn,
    isAdmin,
    login,
    register,
    logout,
    fetchProfile,
    setAuth,
    clearAuth,
    updateProfile
  }
})
