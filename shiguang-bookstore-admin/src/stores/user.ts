import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { UserVO } from '@/types'
import { authApi } from '@/api/request/auth'

const TOKEN_KEY = 'sg_admin_token'

// 用户登录态：token 持久化 localStorage，profile 仅内存
export const useUserStore = defineStore('user', () => {
  const token = ref<string>(localStorage.getItem(TOKEN_KEY) || '')
  const profile = ref<UserVO | null>(null)

  const isLoggedIn = computed(() => !!token.value)
  const isAdmin = computed(() => profile.value?.role === 'ADMIN')

  function setToken(t: string): void {
    token.value = t
    localStorage.setItem(TOKEN_KEY, t)
  }

  function setProfile(p: UserVO | null): void {
    profile.value = p
  }

  async function login(username: string, password: string): Promise<void> {
    const res = await authApi.login({ username, password })
    setToken(res.token)
    setProfile(res.profile)
  }

  function logout(): void {
    token.value = ''
    profile.value = null
    localStorage.removeItem(TOKEN_KEY)
  }

  return { token, profile, isLoggedIn, isAdmin, setToken, setProfile, login, logout }
})
