<script setup lang="ts">
// 价格：¥ 小标 + tabular-nums，支持划线价
withDefaults(
  defineProps<{
    value: number
    origin?: number | null
    size?: 'sm' | 'md' | 'lg'
  }>(),
  { size: 'md', origin: null }
)
</script>

<template>
  <span class="price-text" :class="`is-${size}`">
    <span class="sym">¥</span><span class="num">{{ value.toFixed(2) }}</span>
    <s v-if="origin && origin > value" class="origin">¥{{ origin.toFixed(2) }}</s>
  </span>
</template>

<style scoped lang="scss">
.price-text {
  display: inline-flex;
  align-items: baseline;
  gap: 2px;
  color: var(--c-sale);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  .sym {
    font-size: 0.62em;
    font-weight: 600;
    transform: translateY(-0.08em);
  }
  .num {
    letter-spacing: -0.01em;
  }
  .origin {
    color: var(--c-ink-3);
    font-weight: 400;
    font-size: 0.62em;
    margin-left: 4px;
  }
  &.is-sm {
    font-size: 14px;
  }
  &.is-md {
    font-size: 18px;
  }
  &.is-lg {
    font-size: 26px;
  }
}
</style>
