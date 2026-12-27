// A13 飞入购物车：克隆源元素（通常是书封），沿抛物线飞入目标（购物车图标）
// 只操作 transform/opacity，结束后自动移除克隆节点
interface FlyOptions {
  size?: number
  duration?: number
  arcHeight?: number
}

export function flyToCart(
  source: HTMLElement | null | undefined,
  target: HTMLElement | null | undefined,
  options: FlyOptions = {}
): void {
  if (!source || !target) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const { size = 56, duration = 700, arcHeight = 120 } = options
  const sr = source.getBoundingClientRect()
  const tr = target.getBoundingClientRect()

  const clone = source.cloneNode(true) as HTMLElement
  const style = clone.style
  style.position = 'fixed'
  style.left = `${sr.left + sr.width / 2 - size / 2}px`
  style.top = `${sr.top + sr.height / 2 - size / 2}px`
  style.width = `${size}px`
  style.height = `${size * 1.35}px`
  style.margin = '0'
  style.zIndex = '9999'
  style.pointerEvents = 'none'
  style.borderRadius = '6px'
  style.overflow = 'hidden'
  style.boxShadow = '0 8px 24px rgba(140,55,38,.35)'
  style.transition = `transform ${duration}ms cubic-bezier(.5,-0.2,.6,1), opacity ${duration}ms ease`
  style.willChange = 'transform, opacity'

  document.body.appendChild(clone)
  // 强制排版后启动过渡
  void clone.offsetWidth

  const dx = tr.left + tr.width / 2 - (sr.left + sr.width / 2)
  const dy = tr.top + tr.height / 2 - (sr.top + sr.height / 2)

  // 抛物线：水平匀速用两阶段 keyframes 近似（Web Animations API）
  if (typeof clone.animate === 'function') {
    const anim = clone.animate(
      [
        { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1, offset: 0 },
        {
          transform: `translate(${dx * 0.55}px, ${dy - arcHeight}px) scale(.8) rotate(12deg)`,
          opacity: 1,
          offset: 0.6
        },
        {
          transform: `translate(${dx}px, ${dy}px) scale(.18) rotate(28deg)`,
          opacity: 0.25,
          offset: 1
        }
      ],
      { duration, easing: 'cubic-bezier(.45,0,.7,.4)' }
    )
    anim.onfinish = () => clone.remove()
  } else {
    clone.style.transform = `translate(${dx}px, ${dy}px) scale(.2)`
    clone.style.opacity = '0.3'
    window.setTimeout(() => clone.remove(), duration)
  }

  // 到达时让目标弹一下
  window.setTimeout(() => {
    target.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }],
      { duration: 260, easing: 'cubic-bezier(.34,1.56,.64,1)' }
    )
  }, duration - 120)
}
