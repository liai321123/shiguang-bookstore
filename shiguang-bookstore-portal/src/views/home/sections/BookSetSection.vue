<script setup lang="ts">
// 智能书集楼层：文件夹卡片组（A10）
import type { BookSetVO } from '@/types'
import SectionHeader from '@/components/base/SectionHeader.vue'
import BookSetFolder from '@/components/business/BookSetFolder.vue'

defineProps<{ booksets: BookSetVO[] }>()
</script>

<template>
  <section id="booksets" class="home-section">
    <SectionHeader title="智能书集" en-title="CURATED SETS" accent="gold">
      <template #extra>
        <span class="set-hint">按阅读口味自动整理 · 每次来都有新的书架</span>
      </template>
    </SectionHeader>
    <div class="set-grid">
      <BookSetFolder
        v-for="(s, i) in booksets"
        :key="s.id"
        :bookset="s"
        :index="i"
      />
    </div>
  </section>
</template>

<style scoped lang="scss">
.set-hint {
  font-size: 12.5px;
  color: var(--c-ink-3);
  margin-right: 4px;
}
.set-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 18px;
}
@media (max-width: $bp-pc) {
  .set-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: $bp-pad) {
  .set-grid {
    grid-template-columns: 1fr;
  }
}
</style>
