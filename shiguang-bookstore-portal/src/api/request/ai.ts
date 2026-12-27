// AI 对话（TDD §10.1；M1 走非流式 /user/ai/chat，SSE 传输层 M3 替换，页面不变 —— §16.6）
import http from '../http'
import type { AiAskDTO, AiAskResult, AiSessionVO, ChatMessageVO } from '@/types'

export const aiApi = {
  getSessions(): Promise<AiSessionVO[]> {
    return http.get('/user/ai/sessions')
  },
  createSession(title?: string): Promise<{ id: string; title: string; createTime: string }> {
    return http.post('/user/ai/sessions', { title })
  },
  getMessages(sessionId: string): Promise<ChatMessageVO[]> {
    return http.get(`/user/ai/sessions/${sessionId}/messages`)
  },
  // 非流式兜底（M1 使用）
  ask(data: AiAskDTO): Promise<AiAskResult> {
    return http.post('/user/ai/chat', data)
  }
}
