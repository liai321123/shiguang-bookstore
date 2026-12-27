<script setup lang="ts">
// 图书详情：三栏（大书封 / 信息 / 借阅·购买卡）+ Tabs（简介/目录/试读/评论）+ 相似书架
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { bookApi } from '@/api/request/book'
import { borrowApi } from '@/api/request/borrow'
import { reservationApi } from '@/api/request/borrow'
import { cartStoreAdd } from '@/utils/cartAdd'
import { orderApi } from '@/api/request/order'
import { reviewApi } from '@/api/request/review'
import { useUserStore } from '@/stores/user'
import type { BookDetailVO, BorrowRules, PageResult, ReviewVO } from '@/types'
import BookCover from '@/components/base/BookCover.vue'
import PriceText from '@/components/base/PriceText.vue'
import RatingStars from '@/components/base/RatingStars.vue'
import StockBadge from '@/components/business/StockBadge.vue'
import BookShelfStrip from '@/components/business/BookShelfStrip.vue'
import EmptyState from '@/components/base/EmptyState.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const book = ref<BookDetailVO | null>(null)
const rules = ref<BorrowRules | null>(null)
const loading = ref(true)
const notFound = ref(false)

const tab = ref<'intro' | 'catalog' | 'trial' | 'review'>('intro')
const trialOpen = ref(false)

// 评论
const reviews = ref<ReviewVO[]>([])
const reviewLoading = ref(false)
const reviewLoaded = ref(false)
const reviewPage = ref(1)
const reviewTotal = ref(0)
const myRating = ref(5)
const myContent = ref('')
const submittingReview = ref(false)

// 书封微倾斜
const tilt = ref('')
function onCoverMove(e: MouseEvent): void {
  const el = e.currentTarget as HTMLElement
  const r = el.getBoundingClientRect()
  const px = (e.clientX - r.left) / r.width - 0.5
  const py = (e.clientY - r.top) / r.height - 0.5
  tilt.value = `perspective(900px) rotateY(${px * 8}deg) rotateX(${-py * 6}deg)`
}
function onCoverLeave(): void {
  tilt.value = ''
}

const breadcrumb = computed(() => book.value?.categoryName || '')
const ratingPct = computed(() => (book.value ? book.value.avgRating / 5 * 100 : 0))

async function load(id: string): Promise<void> {
  loading.value = true
  notFound.value = false
  tab.value = 'intro'
  trialOpen.value = false
  try {
    book.value = await bookApi.getBookDetail(id)
  } catch {
    notFound.value = true
    book.value = null
  } finally {
    loading.value = false
  }
}

async function loadReviews(): Promise<void> {
  if (!book.value || reviewLoaded.value) return
  reviewLoading.value = true
  try {
    const res: PageResult<ReviewVO> = await bookApi.getBookReviews(book.value.id, reviewPage.value, 10)
    reviews.value = res.list
    reviewTotal.value = res.total
    reviewLoaded.value = true
  } finally {
    reviewLoading.value = false
  }
}

function switchTab(t: 'intro' | 'catalog' | 'trial' | 'review'): void {
  tab.value = t
  if (t === 'trial' && book.value?.trialContent) trialOpen.value = true
  if (t === 'review') void loadReviews()
}

function guard(): boolean {
  if (userStore.isLoggedIn) return true
  ElMessage.warning('请先登录')
  router.push({ path: '/auth/login', query: { redirect: encodeURIComponent(route.fullPath) } })
  return false
}

async function onBorrow(): Promise<void> {
  if (!book.value || !guard()) return
  if (book.value.stockBorrow <= 0) {
    await reservationApi.create({ bookId: String(book.value.id), type: 'BORROW' })
    ElMessage.success('已预约借书，到馆后我们会通知你')
    return
  }
  await borrowApi.borrowBook(book.value.id)
  ElMessage.success(`借阅成功，请在 ${rules.value?.borrowDays || 30} 天内归还`)
}

async function onAddCart(): Promise<void> {
  if (!book.value || !guard()) return
  if (book.value.stockSale <= 0) {
    await reservationApi.create({ bookId: String(book.value.id), type: 'PURCHASE' })
    ElMessage.success('已预约进货，到货后第一时间通知你')
    return
  }
  await cartStoreAdd(book.value.id, 1)
  ElMessage.success('已加入购物车')
}

async function buyNow(): Promise<void> {
  if (!book.value || !guard()) return
  if (book.value.stockSale <= 0) {
    await reservationApi.create({ bookId: String(book.value.id), type: 'PURCHASE' })
    ElMessage.success('已预约进货，到货后第一时间通知你')
    return
  }
  const res = await orderApi.create({ items: [{ bookId: String(book.value.id), quantity: 1 }] })
  router.push(`/checkout?orderId=${res.orderId}&orderNo=${res.orderNo}&amount=${res.totalAmount}`)
}

function favored(): void {
  ElMessage.info('演示版本暂未开放收藏夹，可在「我的书单」中整理想读的书')
}
function share(): void {
  ElMessage.success('链接已复制（演示）')
}

async function submitReview(): Promise<void> {
  if (!book.value || !guard()) return
  if (!myContent.value.trim()) {
    ElMessage.warning('写两句你的感受吧')
    return
  }
  submittingReview.value = true
  try {
    const res = await reviewApi.addReview(book.value.id, {
      rating: myRating.value,
      content: myContent.value.trim()
    })
    myContent.value = ''
    if (res.pending) {
      ElMessage.success('评论已提交，审核通过后会公开展示')
    } else {
      ElMessage.success('评论发表成功')
      void loadReviews()
    }
  } finally {
    submittingReview.value = false
  }
}

onMounted(async () => {
  await load(String(route.params.id))
  try {
    rules.value = await borrowApi.getRules()
  } catch {
    rules.value = null
  }
})
</script>

<template>
  <div class="book-detail container">
    <template v-if="book">
      <!-- 面包屑 -->
      <nav class="crumbs">
        <router-link to="/">首页</router-link>
        <span>/</span>
        <router-link :to="{ path: '/category', query: { categoryId: book.categoryId } }">
          {{ book.categoryName }}
        </router-link>
        <span>/</span>
        <em class="ellipsis-1">{{ book.title }}</em>
      </nav>

      <!-- 三栏主体 -->
      <section class="hero">
        <!-- 左：书封 -->
        <div class="cover-col">
          <div
            class="cover-stage"
            @mousemove="onCoverMove"
            @mouseleave="onCoverLeave"
          >
            <div class="cover-3d" :style="{ transform: tilt }">
              <BookCover :src="book.cover" :title="book.title" />
            </div>
            <span class="paper-floor"></span>
          </div>
          <div class="cover-actions">
            <button class="ca-btn" :disabled="!book.trialContent" @click="switchTab('trial')">
              📖 试读
            </button>
            <button class="ca-btn" @click="favored">☆ 收藏</button>
            <button class="ca-btn" @click="share">↗ 分享</button>
          </div>
        </div>

        <!-- 中：信息 -->
        <div class="info-col">
          <p class="cat-line">{{ book.categoryName }} · {{ book.publisher }}</p>
          <h1 class="t font-serif">{{ book.title }}</h1>
          <p class="author">
            {{ book.author }} 著 · {{ book.publishYear }} 年出版 · ISBN {{ book.isbn }}
          </p>

          <div class="rating-row">
            <RatingStars :model-value="book.avgRating" :size="15" :show-score="true" />
            <span class="score-num">{{ book.avgRating.toFixed(1) }} 分</span>
            <span class="dot-sep">·</span>
            <button class="link-btn" @click="switchTab('review')">{{ book.reviewCount }} 条评论</button>
          </div>

          <div class="price-line">
            <span class="p-label">纸书定价</span>
            <PriceText :value="book.price" size="lg" />
            <StockBadge
              :stock-borrow="book.stockBorrow"
              :stock-sale="book.stockSale"
            />
          </div>

          <div class="tags">
            <span v-for="t in book.tags" :key="t" class="tag">#{{ t }}</span>
          </div>

          <div class="intro-block">
            <h4>内容简介</h4>
            <p class="intro-text ellipsis-clamp-3">{{ book.description || '这位作者很懒，还没有留下简介。' }}</p>
            <button class="link-btn" @click="switchTab('intro')">展开全文 →</button>
          </div>

          <div class="anchor-row">
            <button @click="switchTab('catalog')">📑 目录</button>
            <button @click="switchTab('trial')" :disabled="!book.trialContent">📖 试读章节</button>
            <button @click="switchTab('review')">💬 读者评论</button>
          </div>
        </div>

        <!-- 右：操作卡 -->
        <aside class="action-col">
          <!-- 借阅卡 -->
          <div class="op-card borrow">
            <div class="op-head">
              <span class="op-ico">📖</span>
              <div>
                <p class="op-t">借阅</p>
                <p v-if="book.stockBorrow > 0" class="op-s">在馆可借 <strong>{{ book.stockBorrow }}</strong> 本</p>
                <p v-else class="op-s out">当前无在馆图书</p>
              </div>
            </div>
            <ul class="op-rules">
              <li>每人最多可借 <strong>{{ rules?.limit ?? 5 }}</strong> 本</li>
              <li>单次借期 <strong>{{ rules?.borrowDays ?? 30 }}</strong> 天，可续借 {{ rules?.renewCount ?? 1 }} 次</li>
              <li>逾期 <strong>¥{{ rules?.finePerDay ?? 0.5 }}</strong> / 本 / 天</li>
            </ul>
            <button class="op-main green" @click="onBorrow">
              {{ book.stockBorrow > 0 ? '一键借书' : '📮 预约到馆' }}
            </button>
          </div>

          <!-- 购买卡 -->
          <div class="op-card sale">
            <div class="op-head">
              <span class="op-ico">🛍</span>
              <div>
                <p class="op-t">购买</p>
                <p v-if="book.stockSale > 0" class="op-s">可售库存 <strong>{{ book.stockSale }}</strong> 本</p>
                <p v-else class="op-s out">暂时售罄</p>
              </div>
            </div>
            <div class="op-price">
              <span class="lab">售价</span>
              <PriceText :value="book.price" size="lg" />
            </div>
            <div class="op-btns">
              <button class="op-half orange" :disabled="book.stockSale === 0" @click="onAddCart">
                加入购物车
              </button>
              <button class="op-half dark" :disabled="book.stockSale === 0" @click="buyNow">
                立即购买
              </button>
            </div>
            <button v-if="book.stockSale === 0" class="op-reserve" @click="onAddCart">
              📮 预约进货，到货通知我
            </button>
          </div>
        </aside>
      </section>

      <!-- Tabs -->
      <section class="tabs-block v-reveal">
        <div class="tabs">
          <button :class="{ on: tab === 'intro' }" @click="switchTab('intro')">简介</button>
          <button :class="{ on: tab === 'catalog' }" @click="switchTab('catalog')">目录</button>
          <button :class="{ on: tab === 'trial' }" :disabled="!book.trialContent" @click="switchTab('trial')">
            试读
          </button>
          <button :class="{ on: tab === 'review' }" @click="switchTab('review')">
            评论 ({{ book.reviewCount }})
          </button>
        </div>

        <div class="tab-panel">
          <div v-if="tab === 'intro'" class="tab-pane">
            <p class="long-text">{{ book.description || '暂无简介。' }}</p>
            <div class="meta-grid">
              <span>作者：{{ book.author }}</span>
              <span>出版社：{{ book.publisher }}</span>
              <span>出版年：{{ book.publishYear }}</span>
              <span>ISBN：{{ book.isbn }}</span>
              <span>分类：{{ book.categoryName }}</span>
              <span>定价：¥{{ book.price.toFixed(2) }}</span>
            </div>
          </div>

          <div v-else-if="tab === 'catalog'" class="tab-pane">
            <pre class="pre-text">{{ book.catalog?.length ? book.catalog.join('\n') : '暂无目录信息。' }}</pre>
          </div>

          <div v-else-if="tab === 'trial'" class="tab-pane">
            <p v-if="book.trialContent" class="pre-text trial">{{ book.trialContent }}</p>
            <EmptyState v-else text="本书暂未开放试读" />
          </div>

          <div v-else class="tab-pane review-pane">
            <!-- 写评论 -->
            <div class="write-review">
              <p class="wr-title">为这本书打个分</p>
              <div class="stars">
                <button
                  v-for="i in 5"
                  :key="i"
                  class="star-btn"
                  :class="{ on: i <= myRating }"
                  @click="myRating = i"
                >★</button>
              </div>
              <textarea
                v-model="myContent"
                class="wr-input"
                rows="3"
                placeholder="写下你的读后感，帮更多读者找到它…"
              ></textarea>
              <div class="wr-foot">
                <span class="pending-tip">评论需审核通过后公开展示</span>
                <button class="wr-submit" :disabled="submittingReview" @click="submitReview">
                  {{ submittingReview ? '提交中…' : '发表评论' }}
                </button>
              </div>
            </div>

            <!-- 评论列表 -->
            <div v-if="reviewLoading" class="rev-loading">评论加载中…</div>
            <div v-else-if="reviews.length" class="review-list">
              <div v-for="r in reviews" :key="r.id" class="review">
                <span class="rv-avatar">{{ r.userNickname.slice(0, 1) }}</span>
                <div class="rv-body">
                  <div class="rv-top">
                    <strong>{{ r.userNickname }}</strong>
                    <RatingStars :model-value="r.rating" :size="12" :show-score="false" />
                    <span class="rv-time">{{ r.createTime?.slice(0, 10) }}</span>
                  </div>
                  <p class="rv-content">{{ r.content }}</p>
                </div>
              </div>
            </div>
            <EmptyState v-else text="还没有评论，来做第一个写读后感的人吧" />
            <p v-if="reviewTotal > reviews.length" class="more-rev">共 {{ reviewTotal }} 条评论，更多评论敬请期待</p>
          </div>
        </div>
      </section>

      <!-- 相似书架 -->
      <section v-if="book.similarBooks?.length" class="similar v-reveal">
        <h2 class="font-serif sim-title">喜欢这本书的人也在看</h2>
        <BookShelfStrip :books="book.similarBooks" />
      </section>
    </template>

    <div v-else-if="loading" class="loading">正在把书从书架上取下来…</div>
    <EmptyState v-else :text="notFound ? '这本书已被借走，再也没回来（404）' : '没有找到这本书'" />

    <!-- 试读抽屉 -->
    <transition name="drawer">
      <div v-if="trialOpen && book?.trialContent" class="drawer-mask" @click.self="trialOpen = false">
        <aside class="drawer" @click.stop>
          <header class="d-head">
            <div>
              <h3 class="font-serif">试读 · {{ book?.title }}</h3>
              <p>{{ book?.author }}</p>
            </div>
            <button class="d-close" @click="trialOpen = false">✕</button>
          </header>
          <div class="d-body">
            <p class="pre-text trial">{{ book.trialContent }}</p>
          </div>
        </aside>
      </div>
    </transition>
  </div>
</template>

<style scoped lang="scss">
.book-detail {
  padding-top: 22px;
  padding-bottom: 30px;
}
.crumbs {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--c-ink-3);
  margin-bottom: 18px;
  a {
    color: var(--c-ink-2);
    &:hover {
      color: var(--c-brand);
    }
  }
  em {
    color: var(--c-ink-3);
    font-style: normal;
  }
}

/* 三栏 */
.hero {
  display: grid;
  grid-template-columns: 340px 1fr 300px;
  gap: 30px;
  background: var(--c-card);
  border-radius: var(--r-lg);
  padding: 30px;
  box-shadow: var(--sh-card);
}
.cover-col {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.cover-stage {
  perspective: 900px;
  padding: 20px 10px 30px;
  display: flex;
  justify-content: center;
  background:
    radial-gradient(ellipse 80% 60% at 50% 40%, rgba(194, 160, 97, 0.16), transparent 70%),
    linear-gradient(180deg, #f4ecdd, #e9ddc7);
  border-radius: var(--r-md);
}
.cover-3d {
  width: 220px;
  transition: transform 0.18s $ease-out-quint;
  animation: sg-pop-in 0.6s $ease-spring both;
  transform-style: preserve-3d;
}
.cover-actions {
  display: flex;
  gap: 10px;
  .ca-btn {
    flex: 1;
    height: 38px;
    border-radius: var(--r-pill);
    border: 1.5px solid var(--c-line);
    background: var(--c-card);
    color: var(--c-ink-2);
    font-size: 13px;
    transition: all 0.2s;
    &:hover:not(:disabled) {
      border-color: var(--c-brand);
      color: var(--c-brand);
      background: var(--c-brand-soft);
    }
    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
  }
}
.info-col {
  min-width: 0;
}
.cat-line {
  font-size: 12px;
  color: var(--c-gold-deep);
  letter-spacing: 0.08em;
}
.t {
  font-size: 30px;
  line-height: 1.35;
  margin: 8px 0 10px;
}
.author {
  font-size: 13.5px;
  color: var(--c-ink-3);
}
.rating-row {
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 16px 0;
  .score-num {
    font-size: 15px;
    font-weight: 700;
    color: var(--c-gold-deep);
  }
  .dot-sep {
    color: var(--c-ink-3);
  }
  .link-btn {
    font-size: 12.5px;
    color: var(--c-ink-3);
    text-decoration: underline;
    &:hover {
      color: var(--c-brand);
    }
  }
}
.price-line {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 18px;
  border-radius: var(--r-md);
  background: linear-gradient(135deg, var(--c-gold-soft), #fbf4e2);
  .p-label {
    font-size: 12.5px;
    color: var(--c-ink-3);
  }
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0 6px;
  .tag {
    font-size: 12px;
    padding: 3px 12px;
    border-radius: var(--r-pill);
    background: var(--c-paper-deep);
    color: var(--c-gold-deep);
  }
}
.intro-block {
  margin-top: 14px;
  h4 {
    font-size: 14px;
    margin-bottom: 8px;
  }
  .intro-text {
    font-size: 13.5px;
    line-height: 1.9;
    color: var(--c-ink-2);
  }
  .link-btn {
    margin-top: 6px;
    font-size: 12.5px;
    color: var(--c-brand);
  }
}
.anchor-row {
  display: flex;
  gap: 10px;
  margin-top: 18px;
  button {
    padding: 7px 16px;
    border-radius: var(--r-pill);
    background: var(--c-paper-deep);
    font-size: 12.5px;
    color: var(--c-ink-2);
    transition: all 0.2s;
    &:hover:not(:disabled) {
      background: var(--c-brand-soft);
      color: var(--c-brand);
    }
    &:disabled {
      opacity: 0.45;
    }
  }
}

/* 右操作卡 */
.action-col {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.op-card {
  border-radius: var(--r-md);
  padding: 18px;
  box-shadow: var(--sh-card);
  border: 1px solid var(--c-line-soft);
  background: var(--c-card);
}
.op-card.borrow {
  border-top: 4px solid var(--c-borrow);
  background: linear-gradient(180deg, #f2f8f4, var(--c-card) 55%);
}
.op-card.sale {
  border-top: 4px solid var(--c-sale);
  background: linear-gradient(180deg, #fdf4ea, var(--c-card) 55%);
}
.op-head {
  display: flex;
  gap: 10px;
  align-items: center;
  .op-ico {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 19px;
    background: var(--c-card);
    box-shadow: var(--sh-card);
  }
  .op-t {
    font-size: 15px;
    font-weight: 700;
  }
  .op-s {
    font-size: 12px;
    color: var(--c-ink-3);
    strong {
      color: var(--c-borrow);
      font-size: 15px;
    }
    &.out strong {
      color: var(--c-sale);
    }
  }
}
.op-rules {
  margin: 14px 0;
  li {
    position: relative;
    padding-left: 14px;
    font-size: 12px;
    line-height: 2;
    color: var(--c-ink-2);
    &::before {
      content: '';
      position: absolute;
      left: 2px;
      top: 14px;
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: var(--c-borrow);
    }
    strong {
      color: var(--c-borrow);
    }
  }
}
.op-main {
  width: 100%;
  height: 42px;
  border-radius: var(--r-pill);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  transition: filter 0.18s, transform 0.18s;
  &.green {
    background: linear-gradient(135deg, #4ba377, var(--c-borrow));
    box-shadow: 0 8px 18px rgba(62, 142, 100, 0.3);
  }
  &:hover {
    filter: brightness(1.06);
    transform: translateY(-2px);
  }
}
.op-price {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin: 12px 0;
  .lab {
    font-size: 12px;
    color: var(--c-ink-3);
  }
}
.op-btns {
  display: flex;
  gap: 8px;
}
.op-half {
  flex: 1;
  height: 40px;
  border-radius: var(--r-pill);
  font-size: 13.5px;
  font-weight: 600;
  color: #fff;
  transition: filter 0.18s, transform 0.18s, opacity 0.18s;
  &.orange {
    background: linear-gradient(135deg, #e08a40, var(--c-sale));
  }
  &.dark {
    background: linear-gradient(135deg, #4a3d32, var(--c-ink));
  }
  &:hover:not(:disabled) {
    filter: brightness(1.07);
    transform: translateY(-2px);
  }
  &:disabled {
    opacity: 0.45;
  }
}
.op-reserve {
  width: 100%;
  margin-top: 8px;
  height: 36px;
  border-radius: var(--r-pill);
  border: 1.5px dashed var(--c-sale);
  color: var(--c-sale);
  font-size: 12.5px;
  background: transparent;
  transition: background 0.2s;
  &:hover {
    background: rgba(212, 121, 46, 0.08);
  }
}

/* Tabs */
.tabs-block {
  margin-top: 22px;
  background: var(--c-card);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-card);
  overflow: hidden;
}
.tabs {
  display: flex;
  border-bottom: 1px solid var(--c-line-soft);
  padding: 0 20px;
  button {
    position: relative;
    padding: 16px 22px;
    font-size: 15px;
    color: var(--c-ink-2);
    transition: color 0.2s;
    &:disabled {
      opacity: 0.4;
    }
    &.on {
      color: var(--c-brand);
      font-weight: 600;
      &::after {
        content: '';
        position: absolute;
        left: 18px;
        right: 18px;
        bottom: -1px;
        height: 3px;
        border-radius: 3px 3px 0 0;
        background: var(--c-brand);
      }
    }
  }
}
.tab-pane {
  padding: 24px 26px 30px;
}
.long-text {
  font-size: 14px;
  line-height: 2;
  color: var(--c-ink-2);
  white-space: pre-wrap;
}
.meta-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px 24px;
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px dashed var(--c-line-soft);
  span {
    font-size: 13px;
    color: var(--c-ink-3);
  }
}
.pre-text {
  font-family: var(--font-serif);
  font-size: 14.5px;
  line-height: 2.1;
  color: var(--c-ink);
  white-space: pre-wrap;
}
.trial {
  max-height: 460px;
  overflow-y: auto;
  background: var(--c-paper);
  border-radius: var(--r-md);
  padding: 22px 26px;
  box-shadow: inset 0 0 0 1px var(--c-line-soft);
}

/* 评论 */
.write-review {
  background: var(--c-paper);
  border-radius: var(--r-md);
  padding: 18px 20px;
}
.wr-title {
  font-size: 14px;
  font-weight: 600;
}
.stars {
  display: flex;
  gap: 4px;
  margin: 10px 0 12px;
}
.star-btn {
  font-size: 24px;
  color: #d8ccb6;
  transition: transform 0.15s $ease-spring, color 0.15s;
  &.on {
    color: var(--c-gold);
    text-shadow: 0 2px 8px rgba(194, 160, 97, 0.4);
  }
  &:hover {
    transform: scale(1.18);
  }
}
.wr-input {
  width: 100%;
  border: 1.5px solid var(--c-line);
  border-radius: var(--r-md);
  background: var(--c-card);
  padding: 12px 14px;
  font-size: 13.5px;
  font-family: inherit;
  outline: none;
  resize: vertical;
  transition: border-color 0.2s;
  &:focus {
    border-color: var(--c-brand);
  }
}
.wr-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
}
.pending-tip {
  font-size: 12px;
  color: var(--c-ink-3);
}
.wr-submit {
  height: 36px;
  padding: 0 24px;
  border-radius: var(--r-pill);
  background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  transition: filter 0.18s;
  &:hover:not(:disabled) {
    filter: brightness(1.07);
  }
}
.review-list {
  margin-top: 22px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.review {
  display: flex;
  gap: 12px;
}
.rv-avatar {
  width: 38px;
  height: 38px;
  flex: none;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--c-gold), var(--c-gold-deep));
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 600;
}
.rv-top {
  display: flex;
  align-items: center;
  gap: 10px;
  strong {
    font-size: 13.5px;
  }
  .rv-time {
    margin-left: auto;
    font-size: 11.5px;
    color: var(--c-ink-3);
  }
}
.rv-content {
  margin-top: 6px;
  font-size: 13.5px;
  line-height: 1.85;
  color: var(--c-ink-2);
}
.rev-loading,
.more-rev {
  text-align: center;
  color: var(--c-ink-3);
  font-size: 13px;
  padding: 18px 0 4px;
}

/* 相似 */
.similar {
  margin-top: 30px;
  background: var(--c-card);
  border-radius: var(--r-lg);
  padding: 24px 26px;
  box-shadow: var(--sh-card);
}
.sim-title {
  font-size: 20px;
  margin-bottom: 14px;
}

.loading {
  padding: 80px 0;
  text-align: center;
  color: var(--c-ink-3);
}

/* 试读抽屉 */
.drawer-mask {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  background: rgba(43, 37, 32, 0.4);
  backdrop-filter: blur(2px);
  display: flex;
  justify-content: flex-end;
}
.drawer {
  width: 560px;
  max-width: 92vw;
  height: 100%;
  background: var(--c-paper);
  box-shadow: -12px 0 40px rgba(43, 37, 32, 0.3);
  display: flex;
  flex-direction: column;
}
.d-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid var(--c-line-soft);
  background: var(--c-card);
  h3 {
    font-size: 18px;
  }
  p {
    font-size: 12px;
    color: var(--c-ink-3);
    margin-top: 3px;
  }
}
.d-close {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  font-size: 15px;
  color: var(--c-ink-2);
  transition: background 0.2s;
  &:hover {
    background: var(--c-paper-deep);
  }
}
.d-body {
  flex: 1;
  overflow-y: auto;
  padding: 26px 30px;
  .trial {
    box-shadow: none;
    background: transparent;
    padding: 0;
    max-height: none;
  }
}
.drawer-enter-active,
.drawer-leave-active {
  transition: opacity 0.3s;
  .drawer {
    transition: transform 0.34s $ease-out-quint;
  }
}
.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
  .drawer {
    transform: translateX(60px);
  }
}

@media (max-width: $bp-pc) {
  .hero {
    grid-template-columns: 260px 1fr;
  }
  .action-col {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
}
@media (max-width: $bp-pad) {
  .hero {
    grid-template-columns: 1fr;
    padding: 18px;
  }
  .action-col {
    grid-template-columns: 1fr;
  }
  .tabs {
    padding: 0 10px;
    overflow-x: auto;
    button {
      padding: 14px 14px;
      white-space: nowrap;
    }
  }
  .meta-grid {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
