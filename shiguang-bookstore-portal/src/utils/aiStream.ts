// AI 流式响应工具：使用 fetch + ReadableStream + TextDecoder 解析 SSE 帧
// 不使用 EventSource（仅支持 GET，不便携带 Authorization 头）

export interface StreamHandlers {
  onMessage: (chunk: string) => void
  onError?: (err: unknown) => void
  onClose?: () => void
}

// 发起流式请求，返回一个可中止控制器
export function startAiStream(
  url: string,
  payload: Record<string, unknown>,
  token: string | null,
  handlers: StreamHandlers
): AbortController {
  const controller = new AbortController()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''

  void (async () => {
    try {
      const resp = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          ...(token ? { Authorization: 'Bearer ' + token } : {})
        },
        body: JSON.stringify(payload)
      })
      if (!resp.ok || !resp.body) {
        handlers.onError?.(new Error('stream failed: HTTP ' + resp.status))
        return
      }
      const reader = resp.body.getReader()
      // 循环读取流
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        let idx = -1
        // SSE 帧以双换行分隔
        while ((idx = buffer.indexOf('\n\n')) >= 0) {
          const frame = buffer.slice(0, idx)
          buffer = buffer.slice(idx + 2)
          const line = parseSseFrame(frame)
          if (line) handlers.onMessage(line)
        }
      }
      handlers.onClose?.()
    } catch (err) {
      if (controller.signal.aborted) {
        handlers.onClose?.()
      } else {
        handlers.onError?.(err)
      }
    }
  })()

  return controller
}

function parseSseFrame(frame: string): string | null {
  let dataLines: string[] = []
  let event: string | null = null
  for (const raw of frame.split('\n')) {
    const line = raw.replace(/\r$/, '')
    if (!line || line.startsWith(':')) continue
    const colon = line.indexOf(':')
    const field = colon > 0 ? line.slice(0, colon) : ''
    const value = colon > 0 ? line.slice(colon + 1).replace(/^ /, '') : ''
    if (field === 'data') dataLines.push(value)
    else if (field === 'event') event = value
  }
  if (event === 'done') return null
  if (dataLines.length === 0) return null
  const data = dataLines.join('\n')
  if (data === '[DONE]') return null
  return data
}
