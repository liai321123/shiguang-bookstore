// 借阅 store：M1 占位结构
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { BorrowVO } from '@/types'

export const useBorrowStore = defineStore('borrow', () => {
  const activeList = ref<BorrowVO[]>([])
  const historyList = ref<BorrowVO[]>([])

  function setActive(list: BorrowVO[]): void {
    activeList.value = list
  }
  function setHistory(list: BorrowVO[]): void {
    historyList.value = list
  }

  return { activeList, historyList, setActive, setHistory }
})
