<script setup lang="ts">
// 结算页：地址（Mock）+ 费用明细 + 模拟支付 + 支付成功打勾
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { orderApi } from '@/api/request/order'
import BookCover from '@/components/base/BookCover.vue'
import PriceText from '@/components/base/PriceText.vue'
import type { OrderVO } from '@/types'

const route = useRoute()
const router = useRouter()

const orderId = computed(() => (route.query.orderId as string) || '')
const orderNo = computed(() => (route.query.orderNo as string) || '')
const queryAmount = computed(() => Number(route.query.amount) || 0)

const order = ref<OrderVO | null>(null)
const loading = ref(true)
const paying = ref(false)
const paid = ref(false)
const remark = ref('')
const payMethod = ref<'MOCK'>('MOCK')

const addresses = [
  { id: 'a1', name: '张同学', phone: '138****6621', place: '时光书店 · 一楼服务台自提', tag: '推荐' },
  { id: 'a2', name: '张同学', phone: '138****6621', place: '槐轩大学 第三教学楼 305（配送）', tag: '' }
]
const addressId = ref('a1')

const amount = computed(() => order.value?.totalAmount ?? queryAmount.value)
const items = computed(() => order.value?.items ?? [])
const totalQty = computed(() => items.value.reduce((s, i) => s + i.quantity, 0))

async function pay(): Promise<void> {
  if (!orderId.value) return
  paying.value = true
  try {
    await orderApi.pay(orderId.value, payMethod.value)
    paid.value = true
    window.scrollTo({ top: 0 })
  } finally {
    paying.value = false
  }
}

function backHome(): void {
  router.push('/')
}
function goOrders(): void {
  router.push('/orders')
}

onMounted(async () => {
  if (!orderId.value) {
    ElMessage.warning('请先从购物车提交订单')
    router.replace('/cart')
    return
  }
  try {
    order.value = await orderApi.getOrderDetail(orderId.value)
  } catch {
    // 详情拉取失败时退回购物车
    router.replace('/cart')
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="checkout-view container">
    <!-- 步骤条 -->
    <ol class="steps">
      <li class="done">① 购物车</li>
      <li :class="{ done: paid }">② 结算支付</li>
      <li :class="{ done: paid }">③ 支付结果</li>
    </ol>

    <!-- 成功态 -->
    <div v-if="paid" class="success-card">
      <div class="check-pop">
        <svg viewBox="0 0 52 52">
          <circle class="ring" cx="26" cy="26" r="24" />
          <path class="tick" fill="none" d="M14 27l8 8 16-17" />
        </svg>
      </div>
      <h2 class="font-serif">支付成功</h2>
      <p class="sub">订单号 <span class="mono">{{ orderNo }}</span></p>
      <p class="wait">书斋正在为你备书，请耐心等待发货通知 ✦</p>
      <div class="actions">
        <button class="btn primary" @click="goOrders">查看订单</button>
        <button class="btn ghost" @click="backHome">回到首页</button>
      </div>
    </div>

    <!-- 结算态 -->
    <div v-else-if="!loading" class="co-layout">
      <div class="co-main">
        <section class="panel">
          <h3 class="font-serif">取书 / 收货方式</h3>
          <div class="addr-list">
            <label
              v-for="a in addresses"
              :key="a.id"
              class="addr"
              :class="{ on: addressId === a.id }"
            >
              <input v-model="addressId" type="radio" :value="a.id" />
              <div class="addr-body">
                <p class="addr-head">
                  <strong>{{ a.name }}</strong>
                  <span>{{ a.phone }}</span>
                  <em v-if="a.tag" class="addr-tag">{{ a.tag }}</em>
                </p>
                <p class="addr-place">{{ a.place }}</p>
              </div>
            </label>
          </div>
        </section>

        <section class="panel">
          <h3 class="font-serif">订单图书 <small>共 {{ totalQty }} 本</small></h3>
          <ul class="item-list">
            <li v-for="it in items" :key="it.id">
              <router-link :to="`/book/${it.bookId}`" class="it-info">
                <BookCover :src="it.book.cover" :title="it.book.title" />
                <div class="it-meta">
                  <p class="t">{{ it.book.title }}</p>
                  <p class="a">{{ it.book.author }}</p>
                </div>
              </router-link>
              <PriceText :value="it.unitPrice" size="sm" />
              <span class="qty">× {{ it.quantity }}</span>
              <PriceText :value="it.subtotal" size="md" />
            </li>
          </ul>
        </section>

        <section class="panel">
          <h3 class="font-serif">支付方式</h3>
          <div class="pay-methods">
            <label class="pm on">
              <input v-model="payMethod" type="radio" value="MOCK" />
              <span class="pm-dot">◉</span>
              <span class="pm-name">模拟支付</span>
              <small>演示环境，点击即支付成功</small>
            </label>
            <label class="pm disabled">
              <input type="radio" disabled />
              <span class="pm-name">微信支付</span>
              <small class="soon">即将开通</small>
            </label>
            <label class="pm disabled">
              <input type="radio" disabled />
              <span class="pm-name">支付宝</span>
              <small class="soon">即将开通</small>
            </label>
          </div>
        </section>

        <section class="panel">
          <h3 class="font-serif">订单备注</h3>
          <textarea v-model="remark" rows="2" maxlength="120" placeholder="选填，有什么想叮嘱书斋的话…" />
        </section>
      </div>

      <aside class="fee-card">
        <h3 class="font-serif">费用明细</h3>
        <div class="fee-line">
          <span>商品金额</span>
          <PriceText :value="amount" size="sm" />
        </div>
        <div class="fee-line">
          <span>运费</span>
          <span class="free">免运费</span>
        </div>
        <div class="fee-line">
          <span>优惠</span>
          <span class="free">暂无</span>
        </div>
        <div class="fee-total">
          <span>应付总额</span>
          <PriceText :value="amount" size="lg" />
        </div>
        <button class="confirm-pay" :disabled="paying" @click="pay">
          {{ paying ? '支付中…' : `确认支付 ¥${amount.toFixed(2)}` }}
        </button>
        <p class="safe">🔒 演示环境不会产生真实交易</p>
      </aside>
    </div>
  </div>
</template>

<style scoped lang="scss">
.checkout-view {
  padding: 26px 0 44px;
}
.steps {
  display: flex;
  justify-content: center;
  gap: 64px;
  margin-bottom: 26px;
  li {
    position: relative;
    font-size: 13.5px;
    color: var(--c-ink-3);
    letter-spacing: 0.06em;
    &.done {
      color: var(--c-brand);
      font-weight: 600;
    }
    &:not(:last-child)::after {
      content: '';
      position: absolute;
      top: 50%;
      left: calc(100% + 20px);
      width: 40px;
      height: 1px;
      background: var(--c-line);
    }
  }
}
.success-card {
  max-width: 520px;
  margin: 30px auto 0;
  background: var(--c-card);
  border-radius: var(--r-xl);
  box-shadow: var(--sh-card);
  padding: 48px 32px 40px;
  text-align: center;
  animation: sg-fade-up 0.55s $ease-out-quint both;
  h2 {
    font-size: 26px;
    margin: 18px 0 10px;
  }
  .sub {
    font-size: 13px;
    color: var(--c-ink-3);
    .mono {
      font-variant-numeric: tabular-nums;
      color: var(--c-ink-2);
      margin-left: 4px;
    }
  }
  .wait {
    margin-top: 8px;
    font-size: 13px;
    color: var(--c-gold-deep);
  }
  .actions {
    display: flex;
    justify-content: center;
    gap: 14px;
    margin-top: 28px;
  }
}
.check-pop {
  width: 84px;
  height: 84px;
  margin: 0 auto;
  svg {
    width: 100%;
    height: 100%;
  }
  .ring {
    fill: none;
    stroke: var(--c-borrow);
    stroke-width: 2.5;
    stroke-dasharray: 151;
    stroke-dashoffset: 151;
    animation: ring-in 0.6s 0.1s $ease-out-quint forwards;
  }
  .tick {
    stroke: var(--c-borrow);
    stroke-width: 3.5;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 40;
    stroke-dashoffset: 40;
    animation: tick-in 0.4s 0.62s $ease-out-quint forwards;
  }
}
@keyframes ring-in {
  to {
    stroke-dashoffset: 0;
  }
}
@keyframes tick-in {
  to {
    stroke-dashoffset: 0;
  }
}
.btn {
  padding: 11px 30px;
  border-radius: var(--r-pill);
  font-size: 14px;
  transition: all 0.2s;
  &.primary {
    background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
    color: #fff;
    box-shadow: 0 8px 20px rgba(176, 74, 54, 0.3);
  }
  &.ghost {
    border: 1px solid var(--c-line);
    color: var(--c-ink-2);
    background: var(--c-card);
  }
  &:hover {
    transform: translateY(-2px);
  }
}
.co-layout {
  display: grid;
  grid-template-columns: 1fr 300px;
  gap: 20px;
  align-items: start;
}
.panel {
  background: var(--c-card);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-card);
  padding: 20px 22px;
  margin-bottom: 16px;
  h3 {
    font-size: 17px;
    margin-bottom: 16px;
    small {
      font-family: var(--font-sans);
      font-size: 12px;
      color: var(--c-ink-3);
      margin-left: 8px;
      font-weight: 400;
    }
  }
  textarea {
    width: 100%;
    border: 1px solid var(--c-line);
    border-radius: var(--r-md);
    padding: 10px 14px;
    background: var(--c-paper);
    font-size: 13px;
    resize: none;
    outline: none;
    &:focus {
      border-color: var(--c-brand);
    }
  }
}
.addr-list {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.addr {
  display: flex;
  gap: 10px;
  border: 1.5px solid var(--c-line-soft);
  border-radius: var(--r-md);
  padding: 14px;
  cursor: pointer;
  transition: all 0.2s;
  input {
    margin-top: 3px;
    accent-color: var(--c-brand);
  }
  &.on {
    border-color: var(--c-brand);
    background: var(--c-brand-soft);
  }
}
.addr-head {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  strong {
    color: var(--c-ink);
  }
  span {
    color: var(--c-ink-3);
    font-size: 12px;
  }
}
.addr-tag {
  font-style: normal;
  font-size: 10.5px;
  padding: 1px 8px;
  border-radius: var(--r-pill);
  background: var(--c-gold);
  color: #fff;
}
.addr-place {
  margin-top: 6px;
  font-size: 12.5px;
  color: var(--c-ink-2);
}
.item-list {
  li {
    display: grid;
    grid-template-columns: 1fr 90px 70px 90px;
    align-items: center;
    gap: 10px;
    padding: 12px 0;
    border-bottom: 1px dashed var(--c-line-soft);
    &:last-child {
      border-bottom: none;
    }
  }
}
.it-info {
  display: flex;
  gap: 12px;
  min-width: 0;
  :deep(.book-cover) {
    width: 46px;
    height: 64px;
    flex: none;
  }
  .t {
    font-size: 13.5px;
    font-weight: 600;
  }
  .a {
    font-size: 12px;
    color: var(--c-ink-3);
    margin-top: 5px;
  }
}
.qty {
  text-align: center;
  font-size: 13px;
  color: var(--c-ink-3);
}
.pay-methods {
  display: grid;
  gap: 10px;
}
.pm {
  display: flex;
  align-items: center;
  gap: 10px;
  border: 1.5px solid var(--c-line-soft);
  border-radius: var(--r-md);
  padding: 13px 16px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
  input {
    accent-color: var(--c-brand);
  }
  &.on {
    border-color: var(--c-brand);
    background: var(--c-brand-soft);
  }
  &.disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .pm-dot {
    color: var(--c-brand);
  }
  .soon {
    margin-left: auto;
    font-size: 11px;
    color: var(--c-ink-3);
  }
}
.fee-card {
  position: sticky;
  top: 124px;
  background: var(--c-card);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-card);
  padding: 22px 20px;
  h3 {
    font-size: 18px;
    margin-bottom: 16px;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--c-line-soft);
  }
}
.fee-line {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: var(--c-ink-2);
  margin-bottom: 12px;
  .free {
    color: var(--c-borrow);
    font-size: 12.5px;
  }
}
.fee-total {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px dashed var(--c-line);
  padding-top: 16px;
  margin-top: 4px;
  font-size: 14px;
}
.confirm-pay {
  width: 100%;
  height: 48px;
  margin-top: 18px;
  border-radius: var(--r-pill);
  background: linear-gradient(135deg, var(--c-sale), #bd6620);
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  box-shadow: 0 10px 22px rgba(212, 121, 46, 0.32);
  transition: all 0.2s;
  &:hover:not(:disabled) {
    transform: translateY(-2px);
  }
  &:disabled {
    opacity: 0.6;
  }
}
.safe {
  margin-top: 10px;
  text-align: center;
  font-size: 11.5px;
  color: var(--c-ink-3);
}
@media (max-width: $bp-pc) {
  .co-layout {
    grid-template-columns: 1fr;
  }
  .fee-card {
    position: static;
  }
}
@media (max-width: $bp-pad) {
  .addr-list {
    grid-template-columns: 1fr;
  }
  .steps {
    gap: 32px;
    li:not(:last-child)::after {
      width: 20px !important;
      left: calc(100% + 10px) !important;
    }
  }
}
</style>
