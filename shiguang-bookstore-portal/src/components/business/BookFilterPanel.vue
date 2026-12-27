<script setup lang="ts">
// 图书筛选侧栏：分类 / 价格区间 / 出版年份 / 可借可买 / 标签
import { computed } from 'vue'
import type { BookQueryParams, CategoryVO } from '@/types'

const props = defineProps<{
  categories: CategoryVO[]
  model: BookQueryParams
  topCategoryId?: string
}>()
const emit = defineEmits<{
  update: [Partial<BookQueryParams>]
  reset: []
}>()

const patch = (p: Partial<BookQueryParams>): void => emit('update', p)

const years = computed(() => {
  const y = new Date().getFullYear()
  const arr: number[] = []
  for (let i = y; i >= 1990; i -= 1) arr.push(i)
  return arr
})

const priceChips = [
  { label: '¥0–30', min: undefined as number | undefined, max: 30 },
  { label: '¥30–60', min: 30, max: 60 },
  { label: '¥60–100', min: 60, max: 100 },
  { label: '¥100+', min: 100, max: undefined }
]

const priceActive = (min?: number, max?: number): boolean =>
  (props.model.minPrice ?? null) === (min ?? null) &&
  (props.model.maxPrice ?? null) === (max ?? null)

const tagText = computed({
  get: () => (props.model.tags ? String(props.model.tags) : ''),
  set: (v: string) => patch({ tags: v || undefined })
})

function numFrom(ev: Event): number | undefined {
  return Number((ev.target as HTMLInputElement).value) || undefined
}
function numFromSelect(ev: Event): number | undefined {
  return Number((ev.target as HTMLSelectElement).value) || undefined
}
</script>

<template>
  <aside class="filter-panel">
    <div class="fp-group">
      <h4 class="fp-title">图书分类</h4>
      <ul class="cat-list">
        <li :class="{ on: !model.categoryId }" @click="patch({ categoryId: undefined })">全部图书</li>
        <li
          v-for="c in categories"
          :key="c.id"
          :class="{ on: (model.categoryId || topCategoryId) === c.id }"
          @click="patch({ categoryId: c.id })"
        >
          {{ c.name }}
        </li>
      </ul>
    </div>

    <div class="fp-group">
      <h4 class="fp-title">价格区间</h4>
      <div class="price-chips">
        <button
          v-for="p in priceChips"
          :key="p.label"
          class="chip"
          :class="{ on: priceActive(p.min, p.max) }"
          @click="patch({ minPrice: p.min, maxPrice: p.max })"
        >
          {{ p.label }}
        </button>
      </div>
      <div class="price-inputs">
        <input
          :value="model.minPrice ?? ''"
          type="number"
          min="0"
          placeholder="最低价"
          @input="patch({ minPrice: numFrom($event) })"
        />
        <span>–</span>
        <input
          :value="model.maxPrice ?? ''"
          type="number"
          min="0"
          placeholder="最高价"
          @input="patch({ maxPrice: numFrom($event) })"
        />
      </div>
    </div>

    <div class="fp-group">
      <h4 class="fp-title">出版年份</h4>
      <div class="year-inputs">
        <select
          :value="model.publishYearFrom ?? ''"
          @change="patch({ publishYearFrom: numFromSelect($event) })"
        >
          <option value="">最早</option>
          <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
        </select>
        <span>–</span>
        <select
          :value="model.publishYearTo ?? ''"
          @change="patch({ publishYearTo: numFromSelect($event) })"
        >
          <option value="">最新</option>
          <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
        </select>
      </div>
    </div>

    <div class="fp-group">
      <h4 class="fp-title">在架方式</h4>
      <div class="avail">
        <button class="chip" :class="{ on: !model.available }" @click="patch({ available: undefined })">不限</button>
        <button class="chip green" :class="{ on: model.available === 'BORROW' }" @click="patch({ available: 'BORROW' })">
          可借
        </button>
        <button class="chip orange" :class="{ on: model.available === 'SALE' }" @click="patch({ available: 'SALE' })">
          可买
        </button>
      </div>
    </div>

    <div class="fp-group">
      <h4 class="fp-title">标签关键词</h4>
      <input v-model="tagText" class="tag-input" placeholder="如：经典 / 编程 / 治愈" />
    </div>

    <button class="reset-btn" @click="emit('reset')">清空全部筛选</button>
  </aside>
</template>

<style scoped lang="scss">
.filter-panel {
  background: var(--c-card);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-card);
  padding: 18px 18px 20px;
  position: sticky;
  top: 124px;
}
.fp-group {
  padding-bottom: 18px;
  margin-bottom: 18px;
  border-bottom: 1px dashed var(--c-line-soft);
  &:last-of-type {
    border-bottom: none;
    margin-bottom: 16px;
  }
}
.fp-title {
  font-size: 13.5px;
  font-weight: 600;
  margin-bottom: 12px;
  color: var(--c-ink);
  position: relative;
  padding-left: 10px;
  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 3px;
    bottom: 3px;
    width: 3px;
    border-radius: 2px;
    background: linear-gradient(180deg, var(--c-brand), var(--c-gold));
  }
}
.cat-list {
  display: flex;
  flex-direction: column;
  li {
    padding: 8px 10px;
    font-size: 13.5px;
    color: var(--c-ink-2);
    border-radius: var(--r-sm);
    cursor: pointer;
    transition: all 0.18s;
    &:hover {
      color: var(--c-brand);
      background: var(--c-paper-deep);
    }
    &.on {
      color: var(--c-brand);
      font-weight: 600;
      background: var(--c-brand-soft);
    }
  }
}
.price-chips,
.avail {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-bottom: 10px;
}
.chip {
  font-size: 12px;
  padding: 5px 12px;
  border-radius: var(--r-pill);
  border: 1px solid var(--c-line);
  background: var(--c-card);
  color: var(--c-ink-2);
  transition: all 0.18s;
  &.on {
    border-color: var(--c-brand);
    color: var(--c-brand);
    background: var(--c-brand-soft);
    font-weight: 600;
  }
  &.green.on {
    border-color: var(--c-borrow);
    color: var(--c-borrow);
    background: rgba(62, 142, 100, 0.1);
  }
  &.orange.on {
    border-color: var(--c-sale);
    color: var(--c-sale);
    background: rgba(212, 121, 46, 0.1);
  }
}
.price-inputs,
.year-inputs {
  display: flex;
  align-items: center;
  gap: 8px;
  input,
  select {
    flex: 1;
    min-width: 0;
    height: 34px;
    padding: 0 10px;
    border: 1px solid var(--c-line);
    border-radius: var(--r-sm);
    background: var(--c-paper);
    font-size: 12.5px;
    outline: none;
    &:focus {
      border-color: var(--c-brand);
    }
  }
  span {
    color: var(--c-ink-3);
  }
}
.tag-input {
  width: 100%;
  height: 36px;
  padding: 0 12px;
  border: 1px solid var(--c-line);
  border-radius: var(--r-sm);
  background: var(--c-paper);
  font-size: 13px;
  outline: none;
  &:focus {
    border-color: var(--c-brand);
  }
}
.reset-btn {
  width: 100%;
  height: 38px;
  border-radius: var(--r-pill);
  border: 1.5px dashed var(--c-line);
  color: var(--c-ink-3);
  font-size: 13px;
  transition: all 0.2s;
  &:hover {
    border-color: var(--c-brand);
    color: var(--c-brand);
    background: var(--c-brand-soft);
  }
}
@media (max-width: $bp-pad) {
  .filter-panel {
    position: static;
  }
}
</style>
