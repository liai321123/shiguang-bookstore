<script setup lang="ts">
// 分类精选：前 4 个分类 Tab，每个 Tab 10 本高分书，懒加载 + 缓存
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { bookApi } from '@/api/request/book'
import type { BookVO, CategoryVO } from '@/types'
import SectionHeader from '@/components/base/SectionHeader.vue'
import BookGrid from '@/components/business/BookGrid.vue'

const props = defineProps<{ categories: CategoryVO[] }>()
const router = useRouter()

const tabs = ref<CategoryVO[]>([])
const activeId = ref('')
const booksMap = new Map<string, BookVO[]>()
const cache = new Map<string, BookVO[]>()
const loading = ref(false)

async function loadTab(id: string): Promise<void> {
  activeId.value = id
  if (cache.has(id)) {
    booksMap.clear()
    booksMap.set(id, cache.get(id)!)
    return
  }
  loading.value = true
  try {
    const res = await bookApi.searchBooks({ categoryId: id, sort: 'rating', page: 1, pageSize: 10 })
    cache.set(id, res.list)
    booksMap.clear()
    booksMap.set(id, res.list)
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  // props 已带分类；兜底自取
  const cats = props.categories.length
    ? props.categories
    : await bookApi.getCategories().catch(() => [])
  tabs.value = cats.slice(0, 4)
  if (tabs.value[0]) void loadTab(tabs.value[0].id)
})

function more(): void {
  router.push({ path: '/category', query: { categoryId: activeId.value } })
}
</script>

<template>
  <section class="cat-pick v-reveal">
    <SectionHeader title="分类精选" en-title="BOOKSHELF PICKS">
      <template #extra>
        <button class="more-cat" @click="more">进书房看看 →</button>
      </template>
    </SectionHeader>

    <div class="tabs">
      <button
        v-for="t in tabs"
        :key="t.id"
        class="tab"
        :class="{ on: t.id === activeId }"
        @click="loadTab(t.id)"
      >
        {{ t.name }}
      </button>
    </div>

    <transition name="fade" mode="out-in">
      <BookGrid :key="activeId" :books="booksMap.get(activeId) || []" :loading="loading" :skeleton-count="10" />
    </transition>
  </section>
</template>

<style scoped lang="scss">
.more-cat {
  font-size: 13px;
  color: var(--c-brand);
}
.tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}
.tab {
  position: relative;
  padding: 8px 20px;
  border-radius: var(--r-pill);
  background: var(--c-card);
  border: 1.5px solid var(--c-line-soft);
  font-size: 13.5px;
  color: var(--c-ink-2);
  transition: all 0.2s $ease-out-quint;
  &:hover {
    border-color: var(--c-gold);
    color: var(--c-gold-deep);
  }
  &.on {
    background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
    border-color: transparent;
    color: #fff;
    font-weight: 600;
    box-shadow: 0 8px 18px rgba(176, 74, 54, 0.28);
  }
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.22s $ease-out-quint;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
