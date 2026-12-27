<script setup lang="ts">
// 回到顶部：滚动 >320px 浮现
import { computed } from 'vue'
import { useWindowScroll, useWindowSize } from '@vueuse/core'

const { y } = useWindowScroll()
const { height } = useWindowSize()
const visible = computed(() => y.value > 320)
const bottom = computed(() => (height.value < 700 ? 92 : 96))

function top(): void {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <transition name="bt">
    <button v-if="visible" class="back-top" :style="{ bottom: bottom + 'px' }" title="回到顶部" @click="top">
      <span class="arrow">↑</span>
      <span class="txt">顶部</span>
    </button>
  </transition>
</template>

<style scoped lang="scss">
.back-top {
  position: fixed;
  right: 28px;
  z-index: var(--z-sticky);
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: var(--c-card);
  box-shadow: var(--sh-pop);
  border: 1px solid var(--c-line-soft);
  color: var(--c-ink-2);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  line-height: 1;
  transition: all 0.2s $ease-out-quint;
  &:hover {
    background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
    color: #fff;
    transform: translateY(-3px);
  }
  .arrow {
    font-size: 15px;
    font-weight: 700;
  }
  .txt {
    font-size: 10px;
    margin-top: 2px;
  }
}
.bt-enter-active,
.bt-leave-active {
  transition: opacity 0.25s, transform 0.25s $ease-out-quint;
}
.bt-enter-from,
.bt-leave-to {
  opacity: 0;
  transform: translateY(16px) scale(0.8);
}
</style>
