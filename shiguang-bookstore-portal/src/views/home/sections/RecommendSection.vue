<script setup lang="ts">
// 为你推荐书架：shelf 横滑 + 换一批（A5）
import type { RecommendBlock } from '@/types'
import SectionHeader from '@/components/base/SectionHeader.vue'
import BookShelfStrip from '@/components/business/BookShelfStrip.vue'

defineProps<{ recommend: RecommendBlock; loading: boolean }>()
const emit = defineEmits<{ refresh: [] }>()
</script>

<template>
  <section class="home-section">
    <SectionHeader title="为你推荐" en-title="FOR YOU">
      <template #extra>
        <span class="basis-tag" v-if="recommend.basis">{{ recommend.basis }}</span>
        <button class="refresh-btn" :disabled="loading" @click="emit('refresh')">
          <span class="r-ico">⟳</span> 换一批
        </button>
      </template>
    </SectionHeader>
    <BookShelfStrip :books="recommend.books" :loading="loading" />
  </section>
</template>

<style scoped lang="scss">
.basis-tag {
  font-size: 12px;
  color: var(--c-gold-deep);
  background: var(--c-gold-soft);
  border-radius: var(--r-pill);
  padding: 4px 13px;
  margin-right: 12px;
}
.refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--c-ink-2);
  padding: 6px 14px;
  border-radius: var(--r-pill);
  border: 1px solid var(--c-line);
  background: var(--c-card);
  transition: all 0.2s;
  .r-ico {
    display: inline-block;
    transition: transform 0.5s $ease-out-quint;
  }
  &:hover:not(:disabled) {
    color: var(--c-brand);
    border-color: var(--c-brand);
  }
  &:hover .r-ico {
    transform: rotate(180deg);
  }
  &:disabled {
    opacity: 0.5;
  }
}
</style>
