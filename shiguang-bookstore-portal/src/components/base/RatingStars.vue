<script setup lang="ts">
// 鎏金星级：只读 / 可输入；支持半星以下按四舍五入显示
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue?: number
    readonly?: boolean
    showScore?: boolean
    count?: number
    size?: number
  }>(),
  { modelValue: 0, readonly: false, showScore: false, count: 0, size: 14 }
)

const emit = defineEmits<{ 'update:modelValue': [v: number] }>()

const full = computed(() => Math.round(props.modelValue))

function pick(n: number): void {
  if (!props.readonly) emit('update:modelValue', n)
}
</script>

<template>
  <span class="rating" :class="{ 'is-readonly': readonly }">
    <i
      v-for="n in 5"
      :key="n"
      class="star"
      :class="{ on: n <= full }"
      :style="{ fontSize: size + 'px' }"
      @click="pick(n)"
    >
      ★
    </i>
    <span v-if="showScore" class="score">{{ modelValue.toFixed(1) }}</span>
    <span v-if="count > 0" class="count">{{ count }} 条评价</span>
  </span>
</template>

<style scoped lang="scss">
.rating {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  .star {
    font-style: normal;
    color: #ddd2bd;
    line-height: 1;
    transition: transform 0.15s $ease-spring, color 0.15s;
    &.on {
      color: var(--c-gold);
      text-shadow: 0 1px 2px rgba(167, 133, 74, 0.25);
    }
  }
  &:not(.is-readonly) .star {
    cursor: pointer;
    &:hover {
      transform: scale(1.25);
    }
  }
  .score {
    color: var(--c-gold-deep);
    font-weight: 700;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }
  .count {
    color: var(--c-ink-3);
    font-size: 12px;
  }
}
</style>
