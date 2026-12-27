// useTyped：打字机效果（A16 AI 回复逐字显现）
import { ref } from 'vue'

export function useTyped(speed = 28) {
  const output = ref('')
  const typing = ref(false)
  let timer: number | null = null

  function clear(): void {
    if (timer !== null) {
      window.clearInterval(timer)
      timer = null
    }
    typing.value = false
  }

  function type(full: string, onDone?: () => void): Promise<void> {
    clear()
    output.value = ''
    typing.value = true
    return new Promise((resolve) => {
      let i = 0
      timer = window.setInterval(() => {
        i += 1
        output.value = full.slice(0, i)
        if (i >= full.length) {
          clear()
          onDone?.()
          resolve()
        }
      }, speed)
    })
  }

  function skipTo(full: string): void {
    clear()
    output.value = full
  }

  return { output, typing, type, skipTo, clear }
}
