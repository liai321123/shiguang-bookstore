<script setup lang="ts">
// TOP10 榜单：金银铜序号 + 书封缩略 + 热度，A11 行依次入场
import { computed } from 'vue'
import type { RankItemVO } from '@/types'
import BookCover from '@/components/base/BookCover.vue'

const props = withDefaults(defineProps<{ items: RankItemVO[]; unit?: string }>(), {
  unit: '次热度'
})

const list = computed(() => props.items.slice(0, 10))
</script>

<template>
  <ol class="rank-list">
    <li v-for="(r, i) in list" :key="r.book.id" class="rank-row" :style="{ transitionDelay: i * 50 + 'ms' }">
      <router-link :to="`/book/${r.book.id}`" class="row-link">
        <span class="no" :class="{ top: r.rank <= 3 }">{{ r.rank }}</span>
        <span class="cover"><BookCover :src="r.book.cover" :title="r.book.title" /></span>
        <span class="meta">
          <span class="title ellipsis-1">{{ r.book.title }}</span>
          <span class="author ellipsis-1">{{ r.book.author }}</span>
        </span>
        <span class="hot">{{ r.hotCount }}<em>{{ unit }}</em></span>
      </router-link>
    </li>
  </ol>
</template>

<style scoped lang="scss">
.rank-list {
  display: flex;
  flex-direction: column;
}
.rank-row {
  animation: sg-fade-up 0.45s $ease-out-quint both;
}
.row-link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 8px;
  border-radius: var(--r-sm);
  transition: background 0.18s;
  &:hover {
    background: var(--c-gold-soft);
    .title {
      color: var(--c-brand);
    }
  }
}
.no {
  flex: none;
  width: 20px;
  text-align: center;
  font-family: var(--font-serif);
  font-size: 17px;
  font-weight: 700;
  color: #b7ad9c;
  font-style: italic;
  &.top {
    font-size: 19px;
    background: linear-gradient(135deg, #d9b25f, #8a5f23);
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
  }
}
.cover {
  flex: none;
  width: 34px;
  :deep(.book-cover) {
    border-radius: 3px;
  }
}
.meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  line-height: 1.35;
  .title {
    font-size: 13px;
    color: var(--c-ink);
    font-weight: 500;
    transition: color 0.18s;
  }
  .author {
    font-size: 11px;
    color: var(--c-ink-3);
  }
}
.hot {
  flex: none;
  font-size: 13px;
  font-weight: 700;
  color: var(--c-gold-deep);
  font-variant-numeric: tabular-nums;
  em {
    font-style: normal;
    font-size: 10px;
    font-weight: 400;
    color: var(--c-ink-3);
    margin-left: 1px;
  }
}
</style>
