<script setup lang="ts">
// 经典常读：5 列网格，经典徽章点缀
import type { BookVO } from '@/types'
import SectionHeader from '@/components/base/SectionHeader.vue'
import BookGrid from '@/components/business/BookGrid.vue'

defineProps<{ books: BookVO[]; loading: boolean }>()
</script>

<template>
  <section class="classic-section v-reveal">
    <SectionHeader title="经典常读" en-title="TIMELESS CLASSICS" more-link="/search?sort=rating">
      <template #extra>
        <span class="seal-tip">经得住反复借阅的书架常客</span>
      </template>
    </SectionHeader>
    <BookGrid :books="books" :loading="loading" :skeleton-count="10" />
  </section>
</template>

<style scoped lang="scss">
.seal-tip {
  font-size: 12.5px;
  color: var(--c-ink-3);
}
</style>
