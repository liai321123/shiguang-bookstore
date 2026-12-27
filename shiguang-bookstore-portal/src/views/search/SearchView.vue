<script setup lang="ts">
// 搜索结果页：URL 同步全部筛选；左筛选栏 + 排序/视图切换工具条 + 网格/列表 + 分页 + 空态推荐
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { bookApi } from '@/api/request/book'
import type { BookQueryParams, BookVO, CategoryVO } from '@/types'
import SearchBar from '@/components/business/SearchBar.vue'
import BookFilterPanel from '@/components/business/BookFilterPanel.vue'
import BookGrid from '@/components/business/BookGrid.vue'
import Pagination from '@/components/base/Pagination.vue'
import EmptyState from '@/components/base/EmptyState.vue'

const route = useRoute()
const router = useRouter()

const PAGE_SIZE = 12
const categories = ref<CategoryVO[]>([])
const books = ref<BookVO[]>([])
const total = ref(0)
const loading = ref(true)
const hotRecommend = ref<BookVO[]>([])
const viewMode = ref<'grid' | 'strip'>('grid')
const filterOpen = ref(false)

const sorts = [
  { value: 'default', label: '综合排序' },
  { value: 'sales', label: '销量优先' },
  { value: 'new', label: '最新上架' },
  { value: 'rating', label: '评分最高' }
] as const

function qStr(): string {
  return (route.query.keyword as string) || ''
}
function qNum(key: string): number | undefined {
  const v = route.query[key]
  if (v === undefined || v === '') return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

const model = computed<BookQueryParams>(() => ({
  keyword: qStr() || undefined,
  categoryId: (route.query.categoryId as string) || undefined,
  minPrice: qNum('minPrice'),
  maxPrice: qNum('maxPrice'),
  publishYearFrom: qNum('publishYearFrom'),
  publishYearTo: qNum('publishYearTo'),
  available: ((route.query.available as string) || undefined) as BookQueryParams['available'],
  tags: (route.query.tags as string) || undefined,
  sort: ((route.query.sort as string) || 'default') as BookQueryParams['sort'],
  page: qNum('page') || 1,
  pageSize: PAGE_SIZE
}))

const pageTitle = computed(() => {
  const kw = qStr()
  return kw ? `搜索：${kw}` : '全部图书'
})

async function load(): Promise<void> {
  loading.value = true
  try {
    const res = await bookApi.searchBooks(model.value)
    books.value = res.list
    total.value = res.total
  } finally {
    loading.value = false
  }
}

function syncQuery(patch: Partial<Record<string, string | number | undefined>>): void {
  const query: Record<string, string> = { ...route.query } as Record<string, string>
  Object.entries(patch).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) delete query[k]
    else query[k] = String(v)
  })
  // 筛选变化回到第 1 页（翻页除外）
  if (!('page' in patch)) delete query.page
  router.replace({ path: '/search', query })
}

function onFilter(patch: Partial<BookQueryParams>): void {
  const q: Record<string, string | number | undefined> = {}
  Object.entries(patch).forEach(([k, v]) => {
    q[k] = v as string | number | undefined
  })
  syncQuery(q)
}

function resetFilter(): void {
  router.replace({ path: '/search', query: model.value.keyword ? { keyword: model.value.keyword } : {} })
}

watch(() => route.query, load, { deep: true })

onMounted(async () => {
  categories.value = await bookApi.getCategories().catch(() => [])
  const hot = await bookApi.searchBooks({ sort: 'sales', page: 1, pageSize: 4 }).catch(() => ({ list: [] as BookVO[] }))
  hotRecommend.value = hot.list
  await load()
})
</script>

<template>
  <div class="search-view">
    <!-- 页头 -->
    <div class="page-hero">
      <div class="container ph-inner">
        <div class="ph-copy">
          <p class="ph-kicker">FIND YOUR BOOK</p>
          <h1 class="font-serif">{{ pageTitle }}</h1>
          <p class="ph-sub">
            共找到 <strong>{{ total }}</strong> 本相关图书
            <span v-if="model.categoryId">
              · {{ categories.find((c) => c.id === model.categoryId)?.name }}
            </span>
          </p>
        </div>
        <div class="ph-search">
          <SearchBar size="lg" />
        </div>
      </div>
    </div>

    <div class="container body">
      <!-- 筛选 -->
      <div class="filter-col" :class="{ open: filterOpen }">
        <BookFilterPanel
          :categories="categories"
          :model="model"
          @update="onFilter"
          @reset="resetFilter"
        />
      </div>

      <!-- 结果 -->
      <div class="result-col">
        <div class="toolbar">
          <button class="filter-toggle" @click="filterOpen = !filterOpen">
            ⚙ 筛选
          </button>
          <div class="sorts">
            <button
              v-for="s in sorts"
              :key="s.value"
              class="sort"
              :class="{ on: model.sort === s.value }"
              @click="syncQuery({ sort: s.value === 'default' ? undefined : s.value })"
            >
              {{ s.label }}
            </button>
          </div>
          <div class="view-switch">
            <button :class="{ on: viewMode === 'grid' }" title="网格视图" @click="viewMode = 'grid'">▦</button>
            <button :class="{ on: viewMode === 'strip' }" title="列表视图" @click="viewMode = 'strip'">≣</button>
          </div>
        </div>

        <BookGrid
          :books="books"
          :loading="loading"
          :skeleton-count="12"
          :variant="viewMode"
        />

        <EmptyState
          v-if="!loading && !books.length"
          title="没有找到相关图书"
          :desc="qStr() ? `没有找到与「${qStr()}」相关的图书，看看大家都在读` : '当前筛选条件下暂无图书，换个条件试试'"
        >
          <template v-if="hotRecommend.length" #action>
            <div class="hot-rec">
              <p class="hr-title font-serif">为你推荐热门好书</p>
              <BookGrid :books="hotRecommend" />
            </div>
          </template>
        </EmptyState>

        <Pagination
          :page="model.page || 1"
          :page-size="PAGE_SIZE"
          :total="total"
          @change="(p) => syncQuery({ page: p === 1 ? undefined : p })"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.search-view {
  padding-bottom: 30px;
}
.page-hero {
  background:
    radial-gradient(circle at 88% -120%, rgba(194, 160, 97, 0.22), transparent 46%),
    linear-gradient(135deg, #f6ecdb, #f1e6d0);
  border-bottom: 1px solid var(--c-line-soft);
  padding: 36px 0 30px;
}
.ph-inner {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 36px;
}
.ph-kicker {
  font-size: 11px;
  letter-spacing: 0.34em;
  color: var(--c-gold-deep);
  margin-bottom: 8px;
}
.ph-copy h1 {
  font-size: 32px;
}
.ph-sub {
  margin-top: 10px;
  font-size: 13.5px;
  color: var(--c-ink-3);
  strong {
    color: var(--c-brand);
    font-size: 16px;
    margin: 0 2px;
  }
}
.ph-search {
  width: 420px;
  flex: none;
}

.body {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 20px;
  padding-top: 24px;
  align-items: start;
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--c-card);
  border-radius: var(--r-md);
  box-shadow: var(--sh-card);
  padding: 10px 14px;
  margin-bottom: 18px;
}
.filter-toggle {
  display: none;
  font-size: 13px;
  padding: 7px 14px;
  border-radius: var(--r-pill);
  border: 1px solid var(--c-line);
  color: var(--c-ink-2);
}
.sorts {
  display: flex;
  gap: 4px;
  flex: 1;
}
.sort {
  padding: 7px 15px;
  border-radius: var(--r-pill);
  font-size: 13px;
  color: var(--c-ink-3);
  transition: all 0.18s;
  &.on {
    background: var(--c-brand-soft);
    color: var(--c-brand);
    font-weight: 600;
  }
  &:hover {
    color: var(--c-brand);
  }
}
.view-switch {
  display: flex;
  background: var(--c-paper-deep);
  border-radius: var(--r-pill);
  padding: 3px;
  button {
    width: 32px;
    height: 28px;
    border-radius: var(--r-pill);
    font-size: 14px;
    color: var(--c-ink-3);
    transition: all 0.18s;
    &.on {
      background: var(--c-card);
      color: var(--c-brand);
      box-shadow: var(--sh-card);
    }
  }
}
.hot-rec {
  width: 100%;
  max-width: 900px;
  margin: 26px auto 0;
  .hr-title {
    font-size: 18px;
    text-align: center;
    margin-bottom: 16px;
    color: var(--c-ink);
  }
}

@media (max-width: $bp-pc) {
  .body {
    grid-template-columns: 200px 1fr;
  }
  .ph-search {
    width: 320px;
  }
}
@media (max-width: $bp-pad) {
  .ph-inner {
    flex-direction: column;
    align-items: stretch;
    gap: 20px;
  }
  .ph-search {
    width: 100%;
  }
  .body {
    grid-template-columns: 1fr;
  }
  .filter-toggle {
    display: inline-block;
  }
  .filter-col {
    display: none;
    &.open {
      display: block;
    }
  }
}
</style>
