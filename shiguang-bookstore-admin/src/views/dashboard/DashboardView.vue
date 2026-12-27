<template>
  <div class="dashboard">
    <el-row :gutter="16">
      <el-col v-for="m in metrics" :key="m.label" :span="6">
        <el-card>
          <div class="dashboard__metric-label">{{ m.label }}</div>
          <div class="dashboard__metric-value">{{ m.value }}</div>
        </el-card>
      </el-col>
    </el-row>
    <el-card class="dashboard__chart">
      <template #header>近 7 日趋势（占位）</template>
      <div ref="chartRef" class="dashboard__chart-body"></div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useECharts, THEME_COLORS } from '@/utils/echarts'

const chartRef = ref<HTMLElement | null>(null)
const { setOption, dispose } = useECharts(chartRef)

const metrics = [
  { label: '在售图书', value: '—' },
  { label: '今日订单', value: '—' },
  { label: '借阅中', value: '—' },
  { label: '待审核评论', value: '—' }
]

onMounted(() => {
  setOption({
    color: [...THEME_COLORS],
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
    },
    yAxis: { type: 'value' },
    series: [{ type: 'line', data: [0, 0, 0, 0, 0, 0, 0], smooth: true }]
  })
})

onBeforeUnmount(() => {
  dispose()
})
</script>

<style scoped lang="scss">
.dashboard {
  &__metric-label {
    color: #909399;
    font-size: 14px;
  }
  &__metric-value {
    font-size: 28px;
    font-weight: 600;
    margin-top: 8px;
  }
  &__chart {
    margin-top: 16px;
  }
  &__chart-body {
    height: 320px;
  }
}
</style>
