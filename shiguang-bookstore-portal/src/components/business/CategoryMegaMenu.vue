<script setup lang="ts">
// 分类巨幕：左列一级分类，右侧该分类高分书海报 + 快捷入口（A3）
import { ref, watch, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { bookApi } from '@/api/request/book'
import type { CategoryVO, BookVO } from '@/types'
import BookCover from '@/components/base/BookCover.vue'
import PriceText from '@/components/base/PriceText.vue'

const props = defineProps<{ categories: CategoryVO[]; visible: boolean }>()
const emit = defineEmits<{ close: [] }>()
const router = useRouter()

const activeId = ref('')
const poster = ref<BookVO | null>(null)
const posterCache = new Map<string, BookVO>()
let reqSeq = 0

watch(
  () => props.visible,
  (v) => {
    if (v && !activeId.value && props.categories[0]) {
      activeId.value = props.categories[0].id
    }
  }
)

watch(activeId, async (id) => {
  if (!id) return
  if (posterCache.has(id)) {
    poster.value = posterCache.get(id)!
    return
  }
  const seq = ++reqSeq
  poster.value = null
  try {
    const res = await bookApi.searchBooks({ categoryId: id, sort: 'rating', page: 1, pageSize: 1 })
    if (seq !== reqSeq) return
    poster.value = res.list[0] || null
    if (poster.value) posterCache.set(id, poster.value)
  } catch {
    /* ignore */
  }
})

function enterCat(id: string): void {
  activeId.value = id
}

function goCategory(id: string): void {
  emit('close')
  router.push({ path: '/category', query: { categoryId: id } })
}

function goPoster(): void {
  if (!poster.value) return
  emit('close')
  router.push(`/book/${poster.value.id}`)
}

onBeforeUnmount(() => {
  reqSeq++
})
</script>

<template>
  <transition name="mega">
    <div v-if="visible" class="mega-mask" @mouseleave="emit('close')">
      <div class="mega" @click.stop>
        <ul class="cats">
          <li
            v-for="c in categories"
            :key="c.id"
            class="cat"
            :class="{ on: c.id === activeId }"
            @mouseenter="enterCat(c.id)"
            @click="goCategory(c.id)"
          >
            <span class="c-name">{{ c.name }}</span>
            <span class="c-arrow">›</span>
          </li>
        </ul>
        <div class="panel">
          <div class="p-head">
            <h3 class="font-serif">
              {{ categories.find((c) => c.id === activeId)?.name }}
            </h3>
            <button class="p-all" @click="goCategory(activeId)">查看该分类全部图书 →</button>
          </div>
          <div class="p-tags">
            <button class="p-chip primary" @click="goCategory(activeId)">
              {{ categories.find((c) => c.id === activeId)?.name }} · 全部
            </button>
            <button class="p-chip" @click="goCategory(activeId)">可借优先</button>
            <button class="p-chip" @click="goCategory(activeId)">最新上架</button>
            <button class="p-chip" @click="goCategory(activeId)">评分最高</button>
          </div>
          <div v-if="poster" class="poster" @click="goPoster">
            <div class="poster-cover"><BookCover :src="poster.cover" :title="poster.title" /></div>
            <div class="poster-meta">
              <p class="t-sub">编辑高分推荐</p>
              <p class="t-name ellipsis-2">{{ poster.title }}</p>
              <p class="t-author">{{ poster.author }} · {{ poster.publisher }}</p>
              <p class="t-rating">★ {{ poster.avgRating.toFixed(1) }} · {{ poster.reviewCount }} 人在读</p>
              <PriceText :value="poster.price" />
            </div>
          </div>
          <div v-else class="poster-loading">正在布置书房…</div>
        </div>
      </div>
    </div>
  </transition>
</template>

<style scoped lang="scss">
.mega-mask {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  z-index: var(--z-mega);
  display: flex;
  justify-content: center;
  padding: 0 20px;
}
.mega {
  width: 100%;
  max-width: var(--container-width, 1240px);
  display: flex;
  background: rgba(255, 253, 249, 0.98);
  border-radius: 0 0 var(--r-lg) var(--r-lg);
  box-shadow: var(--sh-pop);
  overflow: hidden;
  min-height: 320px;
}
.cats {
  width: 210px;
  flex: none;
  background: linear-gradient(180deg, #f3ece0, #ede4d2);
  padding: 10px 0;
}
.cat {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 11px 18px;
  font-size: 14px;
  color: var(--c-ink-2);
  cursor: pointer;
  position: relative;
  transition: all 0.18s;
  .c-arrow {
    opacity: 0;
    color: var(--c-brand);
    transition: all 0.18s;
  }
  &:hover,
  &.on {
    background: var(--c-card);
    color: var(--c-brand);
    font-weight: 600;
    .c-arrow {
      opacity: 1;
      transform: translateX(3px);
    }
  }
  &.on::before {
    content: '';
    position: absolute;
    left: 0;
    top: 8px;
    bottom: 8px;
    width: 3px;
    border-radius: 2px;
    background: var(--c-brand);
  }
}
.panel {
  flex: 1;
  padding: 22px 26px;
}
.p-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  h3 {
    font-size: 20px;
  }
}
.p-all {
  font-size: 13px;
  color: var(--c-brand);
  transition: gap 0.2s;
}
.p-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 14px 0 20px;
}
.p-chip {
  font-size: 12px;
  padding: 5px 14px;
  border-radius: var(--r-pill);
  border: 1px solid var(--c-line);
  color: var(--c-ink-2);
  background: var(--c-card);
  transition: all 0.18s;
  &.primary {
    border-color: var(--c-brand);
    color: var(--c-brand);
    background: var(--c-brand-soft);
    font-weight: 600;
  }
  &:hover {
    border-color: var(--c-brand);
    color: var(--c-brand);
  }
}
.poster {
  display: flex;
  gap: 20px;
  padding: 16px;
  border-radius: var(--r-md);
  background: linear-gradient(135deg, var(--c-gold-soft), #faf6ec);
  cursor: pointer;
  transition: box-shadow 0.25s, transform 0.25s;
  &:hover {
    box-shadow: var(--sh-card);
    transform: translateY(-2px);
  }
}
.poster-cover {
  width: 110px;
  flex: none;
}
.poster-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
  justify-content: center;
}
.t-sub {
  font-size: 11px;
  letter-spacing: 0.2em;
  color: var(--c-gold-deep);
}
.t-name {
  font-family: var(--font-serif);
  font-size: 19px;
  color: var(--c-ink);
}
.t-author {
  font-size: 12px;
  color: var(--c-ink-3);
}
.t-rating {
  font-size: 12px;
  color: var(--c-gold-deep);
}
.poster-loading {
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--c-ink-3);
  font-size: 13px;
}
.mega-enter-active,
.mega-leave-active {
  transition: opacity 0.24s $ease-out-quint;
  .mega {
    transition: transform 0.24s $ease-out-quint, opacity 0.24s;
  }
}
.mega-enter-from,
.mega-leave-to {
  opacity: 0;
  .mega {
    transform: translateY(-14px);
    opacity: 0;
  }
}
</style>
