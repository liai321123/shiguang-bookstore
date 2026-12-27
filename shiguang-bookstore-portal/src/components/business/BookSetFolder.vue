<script setup lang="ts">
// 书集文件夹卡：金棕背板 + 顶部标签舌 + 3 张书封错位叠放（A10）
import type { BookSetVO } from '@/types'
import BookCover from '@/components/base/BookCover.vue'

defineProps<{ bookset: BookSetVO; index?: number }>()
</script>

<template>
  <router-link :to="`/search?q=${encodeURIComponent(bookset.name)}`" class="folder" :style="{ animationDelay: (index || 0) * 120 + 'ms' }">
    <div class="board">
      <span class="tab">{{ bookset.source }}</span>
      <div class="stack">
        <span class="sheet s1"><BookCover :src="bookset.items[1]?.book.cover" /></span>
        <span class="sheet s2"><BookCover :src="bookset.items[2]?.book.cover" /></span>
        <span class="sheet s3"><BookCover :src="bookset.items[0]?.book.cover" /></span>
      </div>
    </div>
    <div class="body">
      <h3 class="name font-serif ellipsis-2">{{ bookset.name }}</h3>
      <p class="desc ellipsis-2">{{ bookset.description }}</p>
      <div class="tags">
        <span v-if="bookset.tagStage" class="tg">{{ bookset.tagStage }}</span>
        <span v-for="g in bookset.tagGoals.slice(0, 2)" :key="g" class="tg goal">{{ g }}</span>
      </div>
      <p class="foot">内含 {{ bookset.items.length }} 本 · 为什么推荐给你 →</p>
    </div>
  </router-link>
</template>

<style scoped lang="scss">
.folder {
  display: flex;
  flex-direction: column;
  border-radius: var(--r-lg);
  overflow: hidden;
  background: var(--c-card);
  box-shadow: var(--sh-card);
  transition: transform 0.3s $ease-out-quint, box-shadow 0.3s;
  animation: sg-fade-up 0.55s $ease-out-quint both;
  &:hover {
    transform: translateY(-8px);
    box-shadow: var(--sh-hover);
    .s1 {
      transform: translate(-26px, -6px) rotate(-9deg);
    }
    .s2 {
      transform: translate(26px, -6px) rotate(9deg);
    }
    .s3 {
      transform: translateY(-10px) scale(1.05);
    }
  }
}
.board {
  position: relative;
  height: 150px;
  background:
    radial-gradient(circle at 20% 10%, rgba(255, 255, 255, 0.14), transparent 60%),
    linear-gradient(135deg, #b98f52, #8a6638);
  display: flex;
  align-items: center;
  justify-content: center;
}
.tab {
  position: absolute;
  top: 0;
  left: 18px;
  background: #f3e6cb;
  color: #8a6638;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 12px 4px;
  border-radius: 0 0 8px 8px;
}
.stack {
  position: relative;
  width: 100%;
  height: 100%;
}
.sheet {
  position: absolute;
  top: 26px;
  width: 72px;
  transition: transform 0.45s $ease-out-quint;
  :deep(.book-cover) {
    border-radius: 4px;
  }
}
.s1 {
  left: calc(50% - 80px);
  transform: translate(-18px, 2px) rotate(-7deg);
  z-index: 1;
  opacity: 0.85;
}
.s2 {
  left: calc(50% + 8px);
  transform: translate(18px, 2px) rotate(7deg);
  z-index: 1;
  opacity: 0.85;
}
.s3 {
  left: calc(50% - 36px);
  z-index: 2;
  transform: translateY(-4px);
}
.body {
  padding: 14px 16px 16px;
}
.name {
  font-size: 17px;
  color: var(--c-ink);
  line-height: 1.4;
  min-height: 2.4em;
}
.desc {
  margin-top: 6px;
  font-size: 12px;
  color: var(--c-ink-3);
  line-height: 1.6;
}
.tags {
  display: flex;
  gap: 6px;
  margin-top: 10px;
  flex-wrap: wrap;
  .tg {
    font-size: 11px;
    padding: 1px 9px;
    border-radius: var(--r-pill);
    background: var(--c-gold-soft);
    color: var(--c-gold-deep);
    &.goal {
      background: var(--c-brand-soft);
      color: var(--c-brand);
    }
  }
}
.foot {
  margin-top: 10px;
  font-size: 12px;
  color: var(--c-ink-2);
  font-weight: 500;
}
</style>
