import * as echarts from 'echarts'
import type { Ref } from 'vue'

// 统一主题色（与 variables.scss 对齐）
export const THEME_COLORS = [
  '#5b8ff9',
  '#5ad8a6',
  '#5d7092',
  '#f6bd16',
  '#e8684a',
  '#6dc8ec'
] as const

type ChartInstance = ReturnType<typeof echarts.init>
type SetOptionArg = Parameters<ChartInstance['setOption']>[0]

export interface UseEChartsReturn {
  setOption: (option: SetOptionArg) => void
  resize: () => void
  dispose: () => void
}

// 封装 ECharts：基于 ref 获取 DOM，懒初始化，统一暴露 setOption/resize/dispose
export function useECharts(domRef: Ref<HTMLElement | null>): UseEChartsReturn {
  let chart: ChartInstance | null = null

  function resize(): void {
    chart?.resize()
  }

  function getChart(): ChartInstance | null {
    if (!domRef.value) return null
    if (!chart) {
      chart = echarts.init(domRef.value)
      window.addEventListener('resize', resize)
    }
    return chart
  }

  function setOption(option: SetOptionArg): void {
    getChart()?.setOption(option)
  }

  function dispose(): void {
    window.removeEventListener('resize', resize)
    chart?.dispose()
    chart = null
  }

  return { setOption, resize, dispose }
}
