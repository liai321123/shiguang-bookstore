<script setup lang="ts">
// 横向书架：一次露出 6 本，大箭头滚动一屏，两端渐隐，stagger 入场
import { ref } from 'vue'
import type { BookVO } from '@/types'
import BookCard from './BookCard.vue'
import SkeletonCard from '@/components/base/SkeletonCard.vue'

const props = withDefaults(
  defineProps<{
    books: BookVO[]
    loading?: boolean
    ribbonNewIds?: string[]
  }>(),
  { loading: false, ribbonNewIds: () => [] }
)

const trackEl = ref<HTMLElement | null>(null)
const canPrev = ref(false)
const canNext = ref(true)

function updateArrows(): void {
  const el = trackEl.value
  if (!el) return
  canPrev.value = el.scrollLeft > 6
  canNext.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 6
}

function scrollByDir(dir: 1 | -1): void {
  const el = trackEl.value
  if (!el) return
  const step = Math.round(el.clientWidth * 0.9)
  el.scrollBy({ left: dir * step, behavior: 'smooth' })
}
</script>

<template>
  <div class="shelf">
    <button
      v-show="canPrev"
      class="nav prev"
      aria-label="上一组"
      @click="scrollByDir(-1)"
    >
      ‹
    </button>
    <div ref="trackEl" class="track" @scroll="updateArrows">
      <div v-if="loading" class="inner">
        <SkeletonCard v-for="n in 8" :key="n" class="cell" />
      </div>
      <div v-else class="inner">
        <div
          v-for="(b, i) in props.books"
          :key="b.id"
          class="cell"
          :style="{ transitionDelay: i * 45 + 'ms' }"
        >
          <BookCard :book="b" :ribbon="ribbonNewIds.includes(b.id) ? 'new' : null" />
        </div>
      </div>
    </div>
    <button
      v-show="canNext"
      class="nav next"
      aria-label="下一组"
      @click="scrollByDir(1)"
    >
      ›
    </button>
  </div>
</template>

<style scoped lang="scss">
.shelf {
  position: relative;
}
.track {
  overflow-x: auto;
  scrollbar-width: none;
  scroll-behavior: smooth;
  &::-webkit-scrollbar {
    display: none;
  }
  // 两端渐隐
  mask-image: linear-gradient(90deg, transparent 0, #000 24px, #000 calc(100% - 24px), transparent 100%);
}
.inner {
  display: flex;
  gap: 16px;
  padding: 4px 2px 10px;
}
.cell {
  flex: 0 0 calc((100% - 80px) / 6);
  min-width: 0;
  animation: sg-fade-up 0.5s $ease-out-quint both;
  :deep(.book-card) {
    height: 100%;
  }
}
.nav {
  position: absolute;
  top: 50%;
  transform: translateY(-60%);
  z-index: 5;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255, 253, 249, 0.95);
  box-shadow: var(--sh-pop);
  color: var(--c-brand);
  font-size: 26px;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s $ease-out-quint, background 0.2s;
  &:hover {
    background: var(--c-brand);
    color: #fff;
    transform: translateY(-60%) scale(1.08);
  }
  &.prev {
    left: -16px;
  }
  &.next {
    right: -16px;
  }
}
@media (max-width: $bp-pc) {
  .cell {
    flex-basis: calc((100% - 48px) / 4);
  }
}
@media (max-width: $bp-pad) {
  .cell {
    flex-basis: calc((100% - 16px) / 2.4);
  }
}
</style>
