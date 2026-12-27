<script setup lang="ts">
// 我的订单：状态 Tab + 订单卡 + 待支付 29:59 倒计时 + 支付/取消/确认收货/再次购买
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { orderApi } from '@/api/request/order'
import { cartStoreAdd } from '@/utils/cartAdd'
import { ORDER_STATUS_LABEL, type OrderStatus } from '@/types/enums'
import BookCover from '@/components/base/BookCover.vue'
import PriceText from '@/components/base/PriceText.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import Pagination from '@/components/base/Pagination.vue'
import type { OrderVO } from '@/types'

const router = useRouter()

defineProps<{ embedded?: boolean }>()

const tabs: { value: OrderStatus | ''; label: string }[] = [
  { value: '', label: '全部' },
  { value: 'PENDING_PAY', label: '待支付' },
  { value: 'PAID', label: '待发货' },
  { value: 'SHIPPED', label: '待收货' },
  { value: 'COMPLETED', label: '已完成' },
  { value: 'CANCELLED', label: '已取消' }
]

const status = ref<OrderStatus | ''>('')
const orders = ref<OrderVO[]>([])
const total = ref(0)
const page = ref(1)
const PAGE_SIZE = 5
const loading = ref(true)

// 倒计时：待支付订单剩余秒（mock 无服务器截止时间，按 30 分钟会话倒计时）
const remainMap = ref<Record<string, number>>({})
let timer: number | undefined

function fmt(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function tick(): void {
  Object.keys(remainMap.value).forEach((id) => {
    if (remainMap.value[id] > 0) remainMap.value[id] -= 1
  })
}

async function load(): Promise<void> {
  loading.value = true
  try {
    const res = await orderApi.getOrders({ status: status.value, page: page.value, pageSize: PAGE_SIZE })
    orders.value = res.list
    total.value = res.total
    res.list.forEach((o) => {
      if (o.status === 'PENDING_PAY' && remainMap.value[o.id] === undefined) {
        remainMap.value[o.id] = 1800
      }
    })
  } finally {
    loading.value = false
  }
}

function switchTab(s: OrderStatus | ''): void {
  status.value = s
  page.value = 1
  load()
}

async function pay(o: OrderVO): Promise<void> {
  router.push({ path: '/checkout', query: { orderId: o.id, orderNo: o.orderNo, amount: o.totalAmount } })
}

async function cancel(o: OrderVO): Promise<void> {
  try {
    await ElMessageBox.confirm('确定取消这笔订单吗？', '取消订单', {
      confirmButtonText: '确定取消',
      cancelButtonText: '再想想',
      type: 'warning'
    })
  } catch {
    return
  }
  await orderApi.cancel(o.id)
  ElMessage.success('订单已取消')
  delete remainMap.value[o.id]
  load()
}

async function confirmReceive(o: OrderVO): Promise<void> {
  await orderApi.confirm(o.id)
  ElMessage.success('已确认收货，愿你读得尽兴')
  load()
}

async function rebuy(o: OrderVO, ev: MouseEvent): Promise<void> {
  const first = o.items[0]
  if (!first) return
  const el = (ev.currentTarget as HTMLElement).closest('.order-card')?.querySelector('.book-cover') as HTMLElement | null
  await cartStoreAdd(first.bookId, first.quantity, el ?? undefined)
  ElMessage.success('已重新加入书篮')
}

const statusLabel = (s: string): string =>
  ORDER_STATUS_LABEL[s as OrderStatus] ?? s

const expired = (o: OrderVO): boolean => o.status === 'PENDING_PAY' && (remainMap.value[o.id] ?? 1) <= 0

onMounted(() => {
  load()
  timer = window.setInterval(tick, 1000)
})
onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<template>
  <div class="orders-view" :class="embedded ? 'is-embedded' : 'container'">
    <header class="page-head">
      <h1 class="font-serif">我的订单</h1>
      <p>在这里追踪每一本正在路上的好书</p>
    </header>

    <div class="tabs">
      <button
        v-for="t in tabs"
        :key="t.value"
        class="tab"
        :class="{ on: status === t.value }"
        @click="switchTab(t.value)"
      >
        {{ t.label }}
      </button>
    </div>

    <div v-if="loading" class="loading-tip">正在翻找你的订单…</div>

    <EmptyState v-else-if="!orders.length" title="还没有相关订单" desc="去挑选几本书，开启第一段书缘吧">
      <template #action>
        <router-link class="go-btn" to="/search">去逛逛书海</router-link>
      </template>
    </EmptyState>

    <div v-else class="order-list">
      <article
        v-for="o in orders"
        :key="o.id"
        class="order-card"
        :class="{ expired: expired(o) }"
      >
        <div class="oc-head">
          <span class="time">{{ o.createTime }}</span>
          <span class="no">订单号 {{ o.orderNo }}</span>
          <span class="spacer"></span>
          <span v-if="o.status === 'PENDING_PAY' && !expired(o)" class="countdown">
            剩余支付时间 <strong>{{ fmt(remainMap[o.id] ?? 1800) }}</strong>
          </span>
          <span v-else-if="expired(o)" class="expired-tip">已超时，请重新下单</span>
          <span class="state" :class="`st-${o.status}`">{{ statusLabel(o.status) }}</span>
        </div>

        <div class="oc-body">
          <div class="books">
            <router-link
              v-for="it in o.items.slice(0, 4)"
              :key="it.id"
              :to="`/book/${it.bookId}`"
              class="bk"
            >
              <BookCover :src="it.book.cover" :title="it.book.title" />
              <span class="bk-qty">×{{ it.quantity }}</span>
            </router-link>
            <span v-if="o.items.length > 4" class="more-bk">等 {{ o.items.length }} 本</span>
          </div>
          <div class="amount">
            <p>共 {{ o.items.reduce((s, i) => s + i.quantity, 0) }} 件</p>
            <PriceText :value="o.totalAmount" size="lg" />
          </div>
        </div>

        <div class="oc-foot">
          <button class="act ghost" @click="router.push(`/book/${o.items[0]?.bookId ?? ''}`)">查看图书</button>
          <template v-if="o.status === 'PENDING_PAY'">
            <button class="act ghost danger" :disabled="expired(o)" @click="cancel(o)">取消订单</button>
            <button class="act primary" :disabled="expired(o)" @click="pay(o)">立即支付</button>
          </template>
          <template v-else-if="o.status === 'SHIPPED'">
            <button class="act primary" @click="confirmReceive(o)">确认收货</button>
          </template>
          <template v-else-if="o.status === 'COMPLETED' || o.status === 'CANCELLED'">
            <button class="act ghost" @click="rebuy(o, $event)">再次购买</button>
          </template>
        </div>
      </article>
    </div>

    <Pagination :page="page" :page-size="PAGE_SIZE" :total="total" @change="(p) => { page = p; load() }" />
  </div>
</template>

<style scoped lang="scss">
.orders-view {
  padding: 28px 0 44px;
}
.page-head {
  margin-bottom: 20px;
  h1 {
    font-size: 28px;
  }
  p {
    margin-top: 6px;
    font-size: 13px;
    color: var(--c-ink-3);
  }
}
.tabs {
  display: flex;
  gap: 6px;
  background: var(--c-card);
  border-radius: var(--r-pill);
  box-shadow: var(--sh-card);
  padding: 5px;
  margin-bottom: 18px;
  overflow-x: auto;
  width: fit-content;
  max-width: 100%;
}
.tab {
  padding: 9px 22px;
  border-radius: var(--r-pill);
  font-size: 13.5px;
  color: var(--c-ink-3);
  white-space: nowrap;
  transition: all 0.2s;
  &.on {
    background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
    color: #fff;
    font-weight: 600;
    box-shadow: 0 5px 12px rgba(176, 74, 54, 0.28);
  }
}
.loading-tip {
  padding: 60px 0;
  text-align: center;
  color: var(--c-ink-3);
  font-size: 13.5px;
}
.go-btn {
  display: inline-block;
  padding: 11px 32px;
  border-radius: var(--r-pill);
  background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
  color: #fff;
  font-size: 14px;
  box-shadow: 0 8px 20px rgba(176, 74, 54, 0.3);
}
.order-card {
  background: var(--c-card);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-card);
  margin-bottom: 16px;
  overflow: hidden;
  animation: sg-fade-up 0.45s $ease-out-quint both;
  &.expired {
    opacity: 0.72;
  }
}
.oc-head {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 20px;
  background: var(--c-paper);
  border-bottom: 1px solid var(--c-line-soft);
  font-size: 12.5px;
  color: var(--c-ink-3);
  .spacer {
    flex: 1;
  }
  .no {
    font-variant-numeric: tabular-nums;
  }
  .countdown strong {
    color: var(--c-brand);
    font-variant-numeric: tabular-nums;
    font-size: 14px;
    margin-left: 2px;
  }
  .expired-tip {
    color: var(--c-ink-3);
  }
  .state {
    font-weight: 600;
    font-size: 13px;
    &.st-PENDING_PAY {
      color: var(--c-sale);
    }
    &.st-PAID,
    &.st-SHIPPED {
      color: var(--c-brand);
    }
    &.st-COMPLETED {
      color: var(--c-borrow);
    }
    &.st-CANCELLED {
      color: var(--c-ink-3);
    }
  }
}
.oc-body {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 18px 20px;
}
.books {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.bk {
  position: relative;
  :deep(.book-cover) {
    width: 54px;
    height: 74px;
  }
  .bk-qty {
    position: absolute;
    right: -6px;
    bottom: -4px;
    background: rgba(43, 37, 32, 0.78);
    color: #fff;
    font-size: 10.5px;
    padding: 1px 7px;
    border-radius: var(--r-pill);
  }
}
.more-bk {
  font-size: 12.5px;
  color: var(--c-ink-3);
}
.amount {
  text-align: right;
  flex: none;
  p {
    font-size: 12px;
    color: var(--c-ink-3);
    margin-bottom: 6px;
  }
}
.oc-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 0 20px 16px;
}
.act {
  padding: 8px 22px;
  border-radius: var(--r-pill);
  font-size: 13px;
  transition: all 0.18s;
  &.ghost {
    border: 1px solid var(--c-line);
    color: var(--c-ink-2);
    background: var(--c-card);
    &:hover:not(:disabled) {
      border-color: var(--c-brand);
      color: var(--c-brand);
    }
    &.danger:hover:not(:disabled) {
      border-color: var(--c-brand);
      color: var(--c-brand);
    }
  }
  &.primary {
    background: linear-gradient(135deg, var(--c-sale), #bd6620);
    color: #fff;
    font-weight: 600;
    box-shadow: 0 6px 14px rgba(212, 121, 46, 0.28);
    &:hover:not(:disabled) {
      transform: translateY(-2px);
    }
  }
  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}
@media (max-width: $bp-pad) {
  .oc-head {
    flex-wrap: wrap;
    gap: 6px 12px;
    .spacer {
      display: none;
    }
  }
  .oc-body {
    flex-direction: column;
    align-items: flex-start;
  }
  .amount {
    text-align: left;
  }
}
</style>
