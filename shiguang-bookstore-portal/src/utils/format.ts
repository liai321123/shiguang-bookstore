// 通用格式化工具

// 时间格式化：'yyyy-MM-dd HH:mm:ss' → 'yyyy-MM-dd HH:mm'
export function formatTime(s?: string | null): string {
  if (!s) return ''
  // 兼容后端 'yyyy-MM-dd HH:mm:ss' 与 ISO
  const d = parseDate(s)
  if (!d) return ''
  return formatDatePart(d) + ' ' + formatTimePart(d)
}

export function formatDate(s?: string | null): string {
  if (!s) return ''
  const d = parseDate(s)
  if (!d) return ''
  return formatDatePart(d)
}

// 金额格式化：分→元 or 直接元，统一 '¥x.xx'
export function formatMoney(n?: number | null): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '¥0.00'
  return '¥' + Number(n).toFixed(2)
}

function parseDate(s: string): Date | null {
  if (/^\d{4}-\d{2}-\d{2}(\s|T)\d{2}:\d{2}(:\d{2})?/.test(s)) {
    const d = new Date(s.replace(' ', 'T'))
    if (!Number.isNaN(d.getTime())) return d
  }
  const t = new Date(s)
  if (!Number.isNaN(t.getTime())) return t
  return null
}

function pad(n: number): string {
  return n < 10 ? '0' + n : String(n)
}

function formatDatePart(d: Date): string {
  return (
    d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
  )
}

function formatTimePart(d: Date): string {
  return pad(d.getHours()) + ':' + pad(d.getMinutes())
}
