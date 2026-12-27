// useCountUp：数字滚动（A20 榜单/统计 count-up，只改 textContent）
import { ref, watch, type Ref } from 'vue'

interface CountUpOptions {
  duration?: number
  decimals?: number
  immediate?: boolean
}

export function useCountUp(target: Ref<number> | (() => number), options: CountUpOptions = {}) {
  const { duration = 900, decimals = 0, immediate = true } = options
  const display = ref('0')
  const done = ref(false)

  function getTarget(): number {
    return typeof target === 'function' ? target() : target.value
  }

  function start(): void {
    const to = getTarget()
    const from = 0
    const t0 = performance.now()
    const ease = (p: number) => 1 - Math.pow(1 - p, 3)

    function tick(now: number): void {
      const p = Math.min(1, (now - t0) / duration)
      const v = from + (to - from) * ease(p)
      display.value = v.toFixed(decimals)
      if (p < 1) {
        requestAnimationFrame(tick)
      } else {
        done.value = true
      }
    }
    requestAnimationFrame(tick)
  }

  if (immediate) start()

  // 支持 ref 目标变化后重跑
  if (typeof target !== 'function') {
    watch(target, () => start())
  }

  return { display, done, start }
}
