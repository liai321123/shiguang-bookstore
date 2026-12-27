// AI 对话 store：M1 占位结构
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { ChatMessageVO } from '@/types'

export const useAiStore = defineStore('ai', () => {
  const messages = ref<ChatMessageVO[]>([])
  const loading = ref(false)

  function setMessages(list: ChatMessageVO[]): void {
    messages.value = list
  }
  function push(msg: ChatMessageVO): void {
    messages.value.push(msg)
  }
  function clear(): void {
    messages.value = []
  }

  return { messages, loading, setMessages, push, clear }
})
