<script setup lang="ts">
// 图书响应式网格：cols 5/3/2，支持骨架态与 list 横版
import type { BookVO } from '@/types'
import BookCard from './BookCard.vue'
import SkeletonCard from '@/components/base/SkeletonCard.vue'

withDefaults(
  defineProps<{
    books: BookVO[]
    loading?: boolean
    skeletonCount?: number
    variant?: 'grid' | 'strip'
    ribbonNewIds?: string[]
  }>(),
  { loading: false, skeletonCount: 10, variant: 'grid', ribbonNewIds: () => [] }
)
</script>

<template>
  <div v-if="loading" class="book-grid">
    <SkeletonCard v-for="n in skeletonCount" :key="n" />
  </div>
  <div v-else-if="variant === 'strip'" class="book-list">
    <BookCard v-for="b in books" :key="b.id" :book="b" variant="strip" />
  </div>
  <div v-else class="book-grid">
    <BookCard
      v-for="b in books"
      :key="b.id"
      :book="b"
      :ribbon="ribbonNewIds.includes(b.id) ? 'new' : null"
    />
  </div>
</template>

<style scoped lang="scss">
.book-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 16px;
}
.book-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
@media (max-width: $bp-wide) {
  .book-grid {
    grid-template-columns: repeat(4, 1fr);
  }
}
@media (max-width: $bp-pc) {
  .book-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}
@media (max-width: $bp-pad) {
  .book-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }
}
</style>
