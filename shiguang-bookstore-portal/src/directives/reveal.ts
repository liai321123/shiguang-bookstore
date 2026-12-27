// v-reveal：滚动进入视口时淡入上移（A4 层位入场）
// 用法：v-reveal / v-reveal="120"（延迟 ms）/ v-reveal="{ delay: 100, y: 26 }"
import type { Directive, DirectiveBinding } from 'vue'

interface RevealOptions {
  delay?: number
  y?: number
  once?: boolean
}

function resolve(binding: DirectiveBinding): RevealOptions {
  const v = binding.value
  if (typeof v === 'number') return { delay: v }
  if (v && typeof v === 'object') return v as RevealOptions
  return {}
}

let observer: IntersectionObserver | null = null

function getObserver(): IntersectionObserver {
  if (observer) return observer
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        const el = entry.target as HTMLElement
        const delay = Number(el.dataset.revealDelay || 0)
        window.setTimeout(() => el.classList.add('is-in'), delay)
        observer?.unobserve(el)
      })
    },
    { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }
  )
  return observer
}

export const reveal: Directive<HTMLElement, RevealOptions | number | undefined> = {
  mounted(el, binding) {
    const opts = resolve(binding)
    if (opts.delay) el.dataset.revealDelay = String(opts.delay)
    if (opts.y) el.style.setProperty('--reveal-y', `${opts.y}px`)
    el.classList.add('reveal')
    // 不支持 IO 时直接显示
    if (typeof IntersectionObserver === 'undefined') {
      el.classList.add('is-in')
      return
    }
    getObserver().observe(el)
  },
  unmounted(el) {
    observer?.unobserve(el)
  }
}
