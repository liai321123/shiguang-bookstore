<script setup lang="ts">
// 书卡：hover 3D 书封 + 操作条（借书竹绿/加购柿橙）+ 角标丝带 + 评分
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { BookVO } from '@/types'
import { useUserStore } from '@/stores/user'
import { useCartStore } from '@/stores/cart'
import { borrowApi } from '@/api/request/borrow'
import BookCover from '@/components/base/BookCover.vue'
import PriceText from '@/components/base/PriceText.vue'
import RatingStars from '@/components/base/RatingStars.vue'
import StockBadge from './StockBadge.vue'

const props = withDefaults(
  defineProps<{
    book: BookVO
    variant?: 'grid' | 'strip'
    ribbon?: 'new' | 'hot' | null
    rank?: number | null
  }>(),
  { variant: 'grid', ribbon: null, rank: null }
)

const emit = defineEmits<{ added: [el: HTMLElement] }>()

const router = useRouter()
const userStore = useUserStore()
const cartStore = useCartStore()

const detailLink = computed(() => `/book/${props.book.id}`)
const isNew = computed(() => props.ribbon === 'new' || (props.rank === null && props.book.publishYear >= 2025))

function requireLogin(): boolean {
  if (userStore.isLoggedIn) return true
  ElMessage.warning('请先登录后再操作')
  router.push({ path: '/auth/login', query: { redirect: encodeURIComponent(router.currentRoute.value.fullPath) } })
  return false
}

async function onBorrow(): Promise<void> {
  if (!requireLogin()) return
  try {
    await borrowApi.borrowBook(props.book.id)
    ElMessage.success(`借阅成功：《${props.book.title}》，请在 30 天内归还`)
  } catch {
    /* http 拦截器已提示 */
  }
}

async function onAddCart(e: MouseEvent): Promise<void> {
  if (!requireLogin()) return
  try {
    await cartStore.add(props.book.id, 1)
    ElMessage.success('已加入购物车')
    emit('added', (e.currentTarget as HTMLElement))
  } catch {
    /* ignore */
  }
}
</script>

<template>
  <div class="book-card" :class="`is-${variant}`">
    <div class="cover-wrap">
      <router-link :to="detailLink" class="cover-link">
        <BookCover :src="book.cover" :title="book.title" />
      </router-link>
      <!-- 角标 -->
      <span v-if="rank && rank <= 3" class="ribbon rank" :class="`r${rank}`">TOP{{ rank }}</span>
      <span v-else-if="isNew" class="ribbon new">NEW</span>
      <span v-if="book.stockBorrow === 0 && book.stockSale === 0" class="ribbon out">无库存</span>

      <!-- hover 操作条 -->
      <div class="action-bar">
        <button
          class="act borrow"
          :disabled="book.stockBorrow === 0"
          @click.stop="onBorrow"
        >
          {{ book.stockBorrow > 0 ? '立即借阅' : '可预约' }}
        </button>
        <button
          class="act cart"
          :disabled="book.stockSale === 0"
          @click.stop="onAddCart"
        >
          {{ book.stockSale > 0 ? '加入购物车' : '售罄' }}
        </button>
      </div>
    </div>

    <router-link :to="detailLink" class="info">
      <p class="title ellipsis-2">{{ book.title }}</p>
      <p class="author ellipsis-1">{{ book.author }} · {{ book.publisher }}</p>
      <div class="meta">
        <RatingStars :model-value="book.avgRating" readonly :size="12" :show-score="true" />
        <span class="reviews">{{ book.reviewCount }} 人在读</span>
      </div>
      <div class="bottom">
        <PriceText :value="book.price" size="sm" />
        <StockBadge
          :stock-borrow="book.stockBorrow"
          :stock-sale="book.stockSale"
          size="sm"
          layout="row"
        />
      </div>
      <ul v-if="variant === 'strip'" class="tags">
        <li v-for="t in book.tags.slice(0, 3)" :key="t" class="tag">{{ t }}</li>
      </ul>
    </router-link>
  </div>
</template>

<style scoped lang="scss">
.book-card {
  background: var(--c-card);
  border-radius: var(--r-md);
  padding: 12px 12px 14px;
  box-shadow: var(--sh-card);
  transition: transform 0.26s $ease-out-quint, box-shadow 0.26s ease;
  display: flex;
  flex-direction: column;

  &:hover {
    transform: translateY(-6px);
    box-shadow: var(--sh-hover);
    .cover-link {
      perspective: 900px;
      :deep(.book-cover) {
        transform: rotateY(-8deg);
      }
    }
    .action-bar {
      opacity: 1;
      transform: translateY(0);
      pointer-events: auto;
    }
  }
}
.cover-wrap {
  position: relative;
  margin-bottom: 10px;
}
.cover-link {
  display: block;
  :deep(.book-cover) {
    transition: transform 0.4s $ease-out-quint;
    transform-origin: left center;
  }
}
.ribbon {
  position: absolute;
  top: 8px;
  left: -2px;
  z-index: 2;
  font-size: 11px;
  font-weight: 700;
  color: #fff;
  padding: 2px 9px 2px 8px;
  border-radius: 0 4px 4px 0;
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.18);
  animation: sg-ribbon-in 0.5s $ease-out-quint both;
  &.new {
    background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
  }
  &.out {
    background: #7c746a;
  }
  &.rank {
    background: linear-gradient(135deg, #d9b25f, #a7854a);
    &.r1 {
      background: linear-gradient(135deg, #e8c56b, #b8892e);
    }
    &.r2 {
      background: linear-gradient(135deg, #cfd6dd, #95a0ab);
    }
    &.r3 {
      background: linear-gradient(135deg, #d9a06d, #a9673a);
    }
  }
}
.action-bar {
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 10px;
  display: flex;
  gap: 6px;
  opacity: 0;
  transform: translateY(10px);
  pointer-events: none;
  transition: all 0.28s $ease-out-quint;
  z-index: 3;
  .act {
    flex: 1;
    height: 32px;
    border-radius: var(--r-pill);
    font-size: 12px;
    font-weight: 600;
    color: #fff;
    backdrop-filter: blur(4px);
    transition: filter 0.18s, transform 0.18s;
    &.borrow {
      background: linear-gradient(135deg, #4ba176, #327450);
      box-shadow: 0 6px 14px rgba(62, 142, 100, 0.35);
    }
    &.cart {
      background: linear-gradient(135deg, #e08a42, #c4641d);
      box-shadow: 0 6px 14px rgba(212, 121, 46, 0.35);
    }
    &:hover:not(:disabled) {
      filter: brightness(1.08);
      transform: translateY(-1px);
    }
    &:disabled {
      background: #b6ad9f;
      cursor: not-allowed;
    }
  }
}
.info {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-height: 0;
}
.title {
  font-size: 14px;
  font-weight: 600;
  color: var(--c-ink);
  line-height: 1.4;
  min-height: 2.4em;
}
.author {
  font-size: 12px;
  color: var(--c-ink-3);
}
.meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  .reviews {
    font-size: 11px;
    color: var(--c-ink-3);
    white-space: nowrap;
  }
}
.bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-top: 2px;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
  .tag {
    font-size: 11px;
    color: var(--c-gold-deep);
    background: var(--c-gold-soft);
    border-radius: 4px;
    padding: 0 6px;
    line-height: 18px;
  }
}

// 横版（list 视图）
.is-strip {
  flex-direction: row;
  gap: 16px;
  padding: 16px;
  .cover-wrap {
    width: 120px;
    flex: none;
    margin-bottom: 0;
  }
  .info {
    flex: 1;
    justify-content: center;
  }
  .title {
    font-size: 16px;
    min-height: 0;
  }
}
@media (max-width: $bp-pad) {
  .action-bar {
    opacity: 1;
    transform: translateY(0);
    pointer-events: auto;
  }
}
</style>
