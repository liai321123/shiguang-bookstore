<script setup lang="ts">
// 分类页：衬线大标 + 面包屑 + 兄弟分类 chips + 筛选栏 + 排序 + 网格 + 分页
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { bookApi } from '@/api/request/book'
import type { BookQueryParams, BookVO, CategoryVO } from '@/types'
import BookFilterPanel from '@/components/business/BookFilterPanel.vue'
import BookGrid from '@/components/business/BookGrid.vue'
import Pagination from '@/components/base/Pagination.vue'
import EmptyState from '@/components/base/EmptyState.vue'

const route = useRoute()
const router = useRouter()
const PAGE_SIZE = 15

const categories = ref<CategoryVO[]>([])
const books = ref<BookVO[]>([])
const total = ref(0)
const loading = ref(true)
const viewMode = ref<'grid' | 'strip'>('grid')
const filterOpen = ref(false)

const sorts = [
  { value: 'default', label: '综合' },
  { value: 'sales', label: '销量' },
  { value: 'new', label: '新书' },
  { value: 'rating', label: '高分' }
] as const

const categoryId = computed(() => (route.query.categoryId as string) || '')

const current = computed(() => categories.value.find((c) => c.id === categoryId.value))

// chips：顶级分类 + 当前分类的兄弟
const chips = computed<CategoryVO[]>(() => {
  const all = categories.value
  if (!current.value) return all.filter((c) => !c.parentId || c.parentId === '0')
  const cur = current.value
  const siblings = all.filter((c) => c.parentId === cur.parentId)
  const list = siblings.length > 1 ? siblings : all.filter((c) => !c.parentId || c.parentId === '0')
  return list
})

function qNum(key: string): number | undefined {
  const v = route.query[key]
  if (v === undefined || v === '') return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

const model = computed<BookQueryParams>(() => ({
  categoryId: categoryId.value || undefined,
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

async function load(): Promise<void> {
  if (!categoryId.value) {
    books.value = []
    total.value = 0
    loading.value = false
    return
  }
  loading.value = true
  try {
    const res = await bookApi.searchBooks(model.value)
    books.value = res.list
    total.value = res.total
  } finally {
    loading.value = false
  }
}

function syncQuery(patch: Partial<BookQueryParams>): void {
  const query: Record<string, string> = { ...route.query } as Record<string, string>
  Object.entries(patch).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) delete query[k]
    else query[k] = String(v)
  })
  if (!('page' in patch)) delete query.page
  router.replace({ path: '/category', query })
}

watch(() => route.query, load, { deep: true })

onMounted(async () => {
  categories.value = await bookApi.getCategories().catch(() => [])
  await load()
})
</script>

<template>
  <div class="category-view">
    <!-- 分类头 -->
    <div class="cat-hero">
      <div class="container">
        <nav class="crumb">
          <router-link to="/">首页</router-link>
          <span>/</span>
          <router-link to="/search">全部图书</router-link>
          <template v-if="current">
            <span>/</span>
            <em>{{ current.name }}</em>
          </template>
        </nav>
        <h1 class="font-serif">{{ current?.name || '全部分类' }}</h1>
        <p class="cat-sub">
          本馆共藏 <strong>{{ total }}</strong> 本相关好书，纸页等你翻阅
        </p>
        <div class="chips">
          <router-link
            v-for="c in chips"
            :key="c.id"
            :to="{ path: '/category', query: { categoryId: c.id } }"
            :class="{ on: c.id === categoryId }"
          >
            {{ c.name }}
          </router-link>
        </div>
      </div>
    </div>

    <div class="container body">
      <div class="filter-col" :class="{ open: filterOpen }">
        <BookFilterPanel
          :categories="categories"
          :model="model"
          :top-category-id="categoryId"
          @update="syncQuery"
          @reset="syncQuery({ categoryId: undefined, minPrice: undefined, maxPrice: undefined, publishYearFrom: undefined, publishYearTo: undefined, available: undefined, tags: undefined })"
        />
      </div>

      <div class="result-col">
        <div class="toolbar">
          <button class="filter-toggle" @click="filterOpen = !filterOpen">⚙ 筛选</button>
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
            <button :class="{ on: viewMode === 'grid' }" @click="viewMode = 'grid'">▦</button>
            <button :class="{ on: viewMode === 'strip' }" @click="viewMode = 'strip'">≣</button>
          </div>
        </div>

        <BookGrid :books="books" :loading="loading" :skeleton-count="15" :variant="viewMode" />

        <EmptyState
          v-if="!loading && !books.length"
          title="这个书架还在整理中"
          desc="暂时没有符合条件的图书，试试其他分类或筛选条件"
        />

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
.cat-hero {
  background:
    radial-gradient(circle at 92% -140%, rgba(176, 74, 54, 0.16), transparent 48%),
    linear-gradient(135deg, #f3e8d4, #efe1c8);
  border-bottom: 1px solid var(--c-line-soft);
  padding: 26px 0 24px;
}
.crumb {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--c-ink-3);
  a {
    color: var(--c-ink-3);
    &:hover {
      color: var(--c-brand);
    }
  }
  em {
    font-style: normal;
    color: var(--c-brand);
  }
}
.cat-hero h1 {
  font-size: 34px;
  margin: 10px 0 6px;
}
.cat-sub {
  font-size: 13px;
  color: var(--c-ink-3);
  strong {
    color: var(--c-brand);
    font-size: 15px;
    margin: 0 2px;
  }
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 16px;
  a {
    padding: 7px 18px;
    border-radius: var(--r-pill);
    border: 1px solid var(--c-line);
    background: rgba(255, 255, 255, 0.55);
    font-size: 13px;
    color: var(--c-ink-2);
    transition: all 0.2s;
    &:hover {
      border-color: var(--c-brand);
      color: var(--c-brand);
      transform: translateY(-2px);
    }
    &.on {
      background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
      border-color: transparent;
      color: #fff;
      font-weight: 600;
      box-shadow: 0 6px 14px rgba(176, 74, 54, 0.28);
    }
  }
}
.body {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 20px;
  padding-top: 24px;
  align-items: start;
  padding-bottom: 30px;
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
@media (max-width: $bp-pc) {
  .body {
    grid-template-columns: 200px 1fr;
  }
}
@media (max-width: $bp-pad) {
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
