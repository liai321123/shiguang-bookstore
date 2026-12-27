// 用户画像（TDD §8.5）
import http from '../http'
import type { UserPortraitVO, ProfileUpdateDTO } from '@/types'

export const userApi = {
  getPortrait(): Promise<UserPortraitVO> {
    return http.get('/user/portrait')
  },
  updatePortrait(data: Partial<ProfileUpdateDTO>): Promise<unknown> {
    return http.put('/user/portrait', data)
  }
}
