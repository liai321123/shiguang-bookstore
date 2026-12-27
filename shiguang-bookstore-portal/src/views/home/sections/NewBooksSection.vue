<script setup lang="ts">
// 新书上架：横向书架，全部 NEW 丝带（A2）
import type { BookVO } from '@/types'
import SectionHeader from '@/components/base/SectionHeader.vue'
import BookShelfStrip from '@/components/business/BookShelfStrip.vue'

const props = defineProps<{ books: BookVO[]; loading: boolean }>()

// 新书楼层：展示的都算 NEW
const ribbonIds = (): string[] => props.books.map((b) => b.id)
</script>

<template>
  <section class="new-section v-reveal">
    <SectionHeader title="新书上架" en-title="FRESH ARRIVALS" accent="gold" more-link="/search?sort=new">
      <template #extra>
        <span class="new-hint">刚拆封的纸墨香 · 先到先借</span>
      </template>
    </SectionHeader>
    <BookShelfStrip :books="books" :loading="loading" :ribbon-new-ids="ribbonIds()" />
  </section>
</template>

<style scoped lang="scss">
.new-hint {
  font-size: 12.5px;
  color: var(--c-ink-3);
}
</style>
