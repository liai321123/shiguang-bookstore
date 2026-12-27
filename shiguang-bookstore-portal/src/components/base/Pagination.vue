<script setup lang="ts">
// 暖色调自研分页：页码 + 上一页/下一页
import { computed } from 'vue'

const props = defineProps<{ page: number; pageSize: number; total: number }>()
const emit = defineEmits<{ change: [number] }>()

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))

const pages = computed(() => {
  const tp = totalPages.value
  const cur = props.page
  if (tp <= 7) return Array.from({ length: tp }, (_, i) => i + 1)
  const set = new Set<number>([1, tp, cur, cur - 1, cur + 1])
  const arr = [...set].filter((p) => p >= 1 && p <= tp).sort((a, b) => a - b)
  const out: (number | '…')[] = []
  arr.forEach((p, i) => {
    if (i > 0 && p - (arr[i - 1] as number) > 1) out.push('…')
    out.push(p)
  })
  return out
})

function go(p: number | string): void {
  if (typeof p !== 'number' || p === props.page) return
  emit('change', p)
}
</script>

<template>
  <nav v-if="total > pageSize" class="pagination">
    <button class="pg-nav" :disabled="page <= 1" @click="go(page - 1)">‹</button>
    <button
      v-for="(p, i) in pages"
      :key="i"
      class="pg-num"
      :class="{ on: p === page, gap: p === '…' }"
      :disabled="p === '…'"
      @click="go(p)"
    >
      {{ p }}
    </button>
    <button class="pg-nav" :disabled="page >= totalPages" @click="go(page + 1)">›</button>
    <span class="pg-total">共 {{ total }} 本</span>
  </nav>
</template>

<style scoped lang="scss">
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  margin-top: 28px;
}
.pg-nav,
.pg-num {
  min-width: 36px;
  height: 36px;
  padding: 0 10px;
  border-radius: var(--r-sm);
  background: var(--c-card);
  border: 1px solid var(--c-line-soft);
  font-size: 13.5px;
  color: var(--c-ink-2);
  box-shadow: var(--sh-card);
  transition: all 0.18s;
  &:hover:not(:disabled) {
    border-color: var(--c-brand);
    color: var(--c-brand);
    transform: translateY(-2px);
  }
  &:disabled {
    cursor: default;
    opacity: 0.5;
  }
}
.pg-num.on {
  background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
  border-color: transparent;
  color: #fff;
  font-weight: 600;
  box-shadow: 0 6px 14px rgba(176, 74, 54, 0.3);
}
.pg-num.gap {
  border: none;
  box-shadow: none;
  background: transparent;
}
.pg-total {
  margin-left: 10px;
  font-size: 12.5px;
  color: var(--c-ink-3);
}
</style>
