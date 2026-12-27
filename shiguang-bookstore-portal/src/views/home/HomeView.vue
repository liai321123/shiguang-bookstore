<script setup lang="ts">
// 首页：Hero / 快捷条 / 推荐书架 / 智能书集 / 双栏（经典·新书·分类精选 + 双榜·公告·书摘）/ 书单广场
import { computed, onMounted, ref } from 'vue'
import { useHomeStore } from '@/stores/home'
import { bookApi } from '@/api/request/book'
import type { CategoryVO } from '@/types'
import HeroSection from './sections/HeroSection.vue'
import QuickNavSection from './sections/QuickNavSection.vue'
import RecommendSection from './sections/RecommendSection.vue'
import BookSetSection from './sections/BookSetSection.vue'
import ClassicSection from './sections/ClassicSection.vue'
import NewBooksSection from './sections/NewBooksSection.vue'
import CategoryPickSection from './sections/CategoryPickSection.vue'
import RightColumn from './sections/RightColumn.vue'
import BookListSquareSection from './sections/BookListSquareSection.vue'

const homeStore = useHomeStore()
const categories = ref<CategoryVO[]>([])
const recommendLoading = ref(false)

const data = computed(() => homeStore.data)

const decoBooks = computed(() => {
  const d = data.value
  if (!d) return []
  return [...d.newBooks, ...d.classic].slice(0, 10)
})

async function refreshRecommend(): Promise<void> {
  recommendLoading.value = true
  try {
    await homeStore.refreshRecommend(Math.floor(Math.random() * 1000) + 1)
  } finally {
    recommendLoading.value = false
  }
}

onMounted(async () => {
  await homeStore.load().catch(() => undefined)
  categories.value = await bookApi.getCategories().catch(() => [])
})
</script>

<template>
  <div class="home-view">
    <!-- 1. Hero -->
    <div class="container hero-wrap">
      <template v-if="data">
        <HeroSection
          :banners="data.banners"
          :recommend="data.recommend"
          :deco-books="decoBooks"
          @refresh="refreshRecommend"
        />
      </template>
      <div v-else class="hero-skeleton">
        <div class="ske-left shimmer"></div>
        <div class="ske-right shimmer"></div>
      </div>
    </div>

    <!-- 2. 快捷入口 -->
    <div class="container">
      <QuickNavSection />
    </div>

    <template v-if="data">
      <!-- 3. 为你推荐 -->
      <div class="container home-section">
        <RecommendSection :recommend="data.recommend" :loading="recommendLoading" @refresh="refreshRecommend" />
      </div>

      <!-- 4. 智能书集 -->
      <div class="container">
        <BookSetSection :booksets="data.booksets" />
      </div>

      <!-- 5/6/7/8. 主体双栏 -->
      <div class="container">
        <div class="main-columns">
          <div class="col-main">
            <ClassicSection :books="data.classic" :loading="false" />
            <NewBooksSection :books="data.newBooks" :loading="false" />
            <CategoryPickSection :categories="categories" />
          </div>
          <div class="col-side">
            <RightColumn
              :borrow-rank="data.borrowRank"
              :sale-rank="data.saleRank"
              :notices="data.notices"
              :quote="data.quote"
            />
          </div>
        </div>
      </div>

      <!-- 9. 书单广场 -->
      <div class="container">
        <BookListSquareSection :booklists="data.booklists || []" />
      </div>
    </template>

    <!-- 数据加载中的骨架 -->
    <div v-else class="container body-skeleton">
      <div v-for="n in 6" :key="n" class="sk-block shimmer"></div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.home-view {
  background:
    radial-gradient(circle at 12% -200px, rgba(194, 160, 97, 0.12), transparent 42%),
    var(--c-paper);
}
.hero-wrap {
  padding-top: 20px;
}
.home-view .home-section {
  margin-top: 46px;
}
.hero-skeleton {
  display: grid;
  grid-template-columns: 62fr 38fr;
  gap: 18px;
  height: 420px;
}
.ske-left,
.ske-right {
  border-radius: var(--r-lg);
}
.ske-left {
  background: linear-gradient(120deg, #8a4a34, #c48a58);
}
.main-columns {
  display: grid;
  grid-template-columns: 8.4fr 3.6fr;
  gap: 22px;
  align-items: start;
}
.col-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 42px;
}
.col-side {
  min-width: 0;
  position: sticky;
  top: 124px;
}
.body-skeleton {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 20px;
  margin-top: 46px;
  margin-bottom: 20px;
}
.sk-block {
  height: 260px;
  border-radius: var(--r-lg);
  background: var(--c-card);
  grid-column: 1 / 2;
}
.sk-block:nth-child(2) {
  grid-column: 1;
}
@media (max-width: $bp-pc) {
  .main-columns {
    grid-template-columns: 1fr;
  }
  .col-side {
    position: static;
  }
  .hero-skeleton {
    grid-template-columns: 1fr;
    height: auto;
  }
  .ske-left {
    height: 360px;
  }
  .ske-right {
    height: 420px;
  }
}
</style>
