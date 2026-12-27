// 通用格式化工具

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

// 时间格式化：'yyyy-MM-dd HH:mm:ss'
export function formatTime(
  value: string | number | Date | null | undefined
): string {
  if (value === null || value === undefined || value === '') return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

// 日期格式化：'yyyy-MM-dd'
export function formatDate(
  value: string | number | Date | null | undefined
): string {
  if (value === null || value === undefined || value === '') return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// 金额格式化：数字元，2 位小数
export function formatMoney(
  value: number | string | null | undefined
): string {
  if (value === null || value === undefined || value === '') return '0.00'
  const num = typeof value === 'string' ? parseFloat(value) : value
  if (Number.isNaN(num)) return '0.00'
  return num.toFixed(2)
}
