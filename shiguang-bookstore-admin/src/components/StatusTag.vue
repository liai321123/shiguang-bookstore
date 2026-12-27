<template>
  <el-tag :type="tagType" effect="light">{{ label }}</el-tag>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ status: string }>()

type TagType = 'success' | 'warning' | 'info' | 'danger' | 'primary' | ''

// 状态 → 颜色/中文标签 映射（覆盖 §6.5 常用枚举）
const MAP: Record<string, { type: TagType; label: string }> = {
  // 用户
  ACTIVE: { type: 'success', label: '正常' },
  DISABLED: { type: 'danger', label: '禁用' },
  // 图书
  ON_SHELF: { type: 'success', label: '在售' },
  OFF_SHELF: { type: 'info', label: '下架' },
  OUT_OF_STOCK: { type: 'danger', label: '缺货' },
  // 借阅
  BORROWING: { type: 'warning', label: '借阅中' },
  RETURNED: { type: 'success', label: '已归还' },
  OVERDUE: { type: 'danger', label: '已逾期' },
  // 预约 / 通用待处理
  PENDING: { type: 'warning', label: '待处理' },
  FULFILLED: { type: 'success', label: '已满足' },
  CANCELLED: { type: 'info', label: '已取消' },
  EXPIRED: { type: 'info', label: '已过期' },
  // 订单
  PAID: { type: 'primary', label: '已支付' },
  SHIPPED: { type: 'primary', label: '已发货' },
  COMPLETED: { type: 'success', label: '已完成' },
  REFUNDED: { type: 'info', label: '已退款' },
  // 评论
  APPROVED: { type: 'success', label: '通过' },
  REJECTED: { type: 'danger', label: '驳回' }
}

const tagType = computed<TagType>(() => MAP[props.status]?.type ?? 'info')
const label = computed(() => MAP[props.status]?.label ?? props.status)
</script>
