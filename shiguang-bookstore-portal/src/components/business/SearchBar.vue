<script setup lang="ts">
// 搜索框 + 联想面板：debounce 250ms、↑↓/Enter/ESC 键盘操作、书名高亮
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { bookApi } from '@/api/request/book'
import type { BookVO, SuggestResult } from '@/types'
import BookCover from '@/components/base/BookCover.vue'

withDefaults(defineProps<{ size?: 'md' | 'lg'; placeholder?: string }>(), {
  size: 'md',
  placeholder: '搜索书名 / 作者 / ISBN'
})

const router = useRouter()
const keyword = ref('')
const open = ref(false)
const loading = ref(false)
const suggest = ref<SuggestResult | null>(null)
const activeIdx = ref(-1)
const boxRef = ref<HTMLElement | null>()
let timer: number | null = null

// 联想行：图书 + 固定入口（搜全部）
interface Row {
  type: 'book' | 'all' | 'cat'
  label: string
  book?: BookVO
  to?: string
}

const rows = computed<Row[]>(() => {
  const r: Row[] = []
  if (keyword.value.trim() && suggest.value) {
    suggest.value.books.slice(0, 6).forEach((b) =>
      r.push({ type: 'book', label: b.title, book: b as BookVO, to: `/book/${b.id}` })
    )
    r.push({ type: 'all', label: `搜索「${keyword.value.trim()}」相关图书`, to: `/search?keyword=${encodeURIComponent(keyword.value.trim())}` })
  }
  return r
})

watch(keyword, (v) => {
  if (timer !== null) window.clearTimeout(timer)
  activeIdx.value = -1
  if (!v.trim()) {
    suggest.value = null
    open.value = false
    return
  }
  open.value = true
  loading.value = true
  timer = window.setTimeout(async () => {
    try {
      suggest.value = await bookApi.suggest(v.trim())
    } finally {
      loading.value = false
    }
  }, 250)
})

function onDocClick(e: MouseEvent): void {
  if (boxRef.value && !boxRef.value.contains(e.target as Node)) open.value = false
}
document.addEventListener('click', onDocClick)
onBeforeUnmount(() => document.removeEventListener('click', onDocClick))

function submit(): void {
  const kw = keyword.value.trim()
  if (!kw) return
  open.value = false
  router.push(`/search?keyword=${encodeURIComponent(kw)}`)
}

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    activeIdx.value = Math.min(rows.value.length - 1, activeIdx.value + 1)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    activeIdx.value = Math.max(-1, activeIdx.value - 1)
  } else if (e.key === 'Enter') {
    if (activeIdx.value >= 0 && rows.value[activeIdx.value]?.to) {
      open.value = false
      router.push(rows.value[activeIdx.value].to!)
    } else {
      submit()
    }
  } else if (e.key === 'Escape') {
    open.value = false
  }
}

function highlight(text: string): string {
  const kw = keyword.value.trim()
  if (!kw) return text
  return text.replace(new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), (m) => `⟦${m}⟧`)
}

function pickHot(kw: string): void {
  keyword.value = kw
  nextTick(submit)
}
</script>

<template>
  <div ref="boxRef" class="search-bar" :class="[`is-${size}`, { 'is-open': open }]">
    <div class="input-wrap">
      <span class="icon">🔍</span>
      <input
        v-model="keyword"
        class="kw"
        :placeholder="placeholder"
        @focus="open = !!keyword.trim()"
        @keydown="onKeydown"
      />
      <button v-if="keyword" class="clear" @click="keyword = ''">✕</button>
      <button class="submit" @click="submit">搜 索</button>
    </div>

    <transition name="drop">
      <div v-if="open" class="panel">
        <div v-if="!keyword.trim() && suggest?.hotKeywords?.length" class="group">
          <p class="g-title">热门搜索</p>
          <div class="hot">
            <button v-for="h in suggest.hotKeywords" :key="h" class="hot-tag" @click="pickHot(h)">{{ h }}</button>
          </div>
        </div>

        <template v-else>
          <p class="g-title">图书</p>
          <div v-if="loading" class="loading-tip">正在找书…</div>
          <template v-else>
            <router-link
              v-for="(r, i) in rows"
              :key="r.type + i"
              :to="r.to!"
              class="row"
              :class="{ active: i === activeIdx, all: r.type === 'all' }"
              @click="open = false"
            >
              <template v-if="r.book">
                <span class="mini-cover"><BookCover :src="r.book.cover" :title="r.book.title" /></span>
                <span class="r-meta">
                  <span class="r-title" v-html="highlight(r.label).replace(/⟦/g, '<em>').replace(/⟧/g, '</em>')"></span>
                  <span class="r-author">{{ r.book.author }}</span>
                </span>
              </template>
              <span v-else class="r-all">{{ r.label }} →</span>
            </router-link>
            <p v-if="!rows.length" class="empty-tip">
              没有直接匹配，回车搜索「{{ keyword }}」
            </p>
          </template>
        </template>
      </div>
    </transition>
  </div>
</template>

<style scoped lang="scss">
.search-bar {
  position: relative;
  width: 100%;
}
.input-wrap {
  display: flex;
  align-items: center;
  background: var(--c-card);
  border: 2px solid var(--c-brand);
  border-radius: var(--r-pill);
  overflow: visible;
  transition: box-shadow 0.2s;
}
.is-open .input-wrap {
  box-shadow: 0 0 0 4px rgba(176, 74, 54, 0.1);
}
.icon {
  padding-left: 16px;
  font-size: 15px;
  opacity: 0.7;
}
.kw {
  flex: 1;
  min-width: 0;
  height: 40px;
  border: none;
  outline: none;
  background: transparent;
  padding: 0 10px;
  font-size: 14px;
  color: var(--c-ink);
}
.is-lg .kw {
  height: 48px;
  font-size: 15px;
}
.clear {
  color: var(--c-ink-3);
  font-size: 12px;
  padding: 0 10px;
}
.submit {
  flex: none;
  margin-right: 4px;
  height: 32px;
  padding: 0 22px;
  border-radius: var(--r-pill);
  background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  transition: filter 0.18s;
  &:hover {
    filter: brightness(1.08);
  }
}
.is-lg .submit {
  height: 40px;
  padding: 0 28px;
}
.panel {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  right: 0;
  z-index: var(--z-dropdown);
  background: var(--c-card);
  border-radius: var(--r-md);
  box-shadow: var(--sh-pop);
  padding: 10px 6px;
  max-height: 420px;
  overflow-y: auto;
}
.g-title {
  font-size: 11px;
  color: var(--c-ink-3);
  letter-spacing: 0.1em;
  padding: 4px 12px 6px;
}
.hot {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 0 12px 6px;
}
.hot-tag {
  font-size: 12px;
  padding: 4px 12px;
  border-radius: var(--r-pill);
  background: var(--c-paper-deep);
  color: var(--c-ink-2);
  transition: all 0.18s;
  &:hover {
    background: var(--c-brand-soft);
    color: var(--c-brand);
  }
}
.row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 12px;
  border-radius: var(--r-sm);
  &.active,
  &:hover {
    background: var(--c-brand-soft);
  }
  :deep(em) {
    color: var(--c-brand);
    font-style: normal;
    font-weight: 700;
  }
}
.mini-cover {
  width: 30px;
  flex: none;
}
.r-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.r-title {
  font-size: 13px;
  color: var(--c-ink);
}
.r-author {
  font-size: 11px;
  color: var(--c-ink-3);
}
.r-all,
.all {
  font-size: 13px;
  color: var(--c-brand);
  font-weight: 500;
}
.loading-tip,
.empty-tip {
  padding: 12px;
  font-size: 12px;
  color: var(--c-ink-3);
  text-align: center;
}
.drop-enter-active,
.drop-leave-active {
  transition: opacity 0.2s $ease-out-quint, transform 0.2s $ease-out-quint;
}
.drop-enter-from,
.drop-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
