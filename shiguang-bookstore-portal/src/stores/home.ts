// 首页 store：承载 /portal/home 聚合数据
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { HomeData } from '@/types'
import { homeApi } from '@/api/request/home'

export const useHomeStore = defineStore('home', () => {
  const data = ref<HomeData | null>(null)
  const loading = ref(false)

  async function load(force = false): Promise<HomeData> {
    if (data.value && !force) return data.value
    loading.value = true
    try {
      data.value = await homeApi.getHome()
      return data.value
    } finally {
      loading.value = false
    }
  }

  // 换一批推荐（直接替换 recommend）
  async function refreshRecommend(seed: number): Promise<void> {
    const block = await homeApi.getRecommend(seed)
    if (data.value) data.value = { ...data.value, recommend: block }
  }

  return { data, loading, load, refreshRecommend }
})
