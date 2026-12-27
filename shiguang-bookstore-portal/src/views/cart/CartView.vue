<script setup lang="ts">
// 购物车：左条目列表（勾选/步进/小计/删除收起动画 A23）+ 右 280 结算卡
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useCartStore } from '@/stores/cart'
import { orderApi } from '@/api/request/order'
import BookCover from '@/components/base/BookCover.vue'
import PriceText from '@/components/base/PriceText.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import type { CartItemVO } from '@/types'

const router = useRouter()
const cart = useCartStore()

const removingIds = ref<Set<string>>(new Set())
const submitting = ref(false)

const selectedIds = computed(() => cart.selectedItems.map((i) => i.id))

async function toggleItem(item: CartItemVO, val: boolean): Promise<void> {
  await cart.update(item.id, { selected: val })
}

function checked(ev: Event): boolean {
  return (ev.target as HTMLInputElement).checked
}

async function changeQty(item: CartItemVO, delta: number): Promise<void> {
  const max = item.book.stockSale && item.book.stockSale > 0 ? item.book.stockSale : 99
  const q = Math.min(max, Math.max(1, item.quantity + delta))
  if (q === item.quantity) {
    if (q === max) ElMessage.warning('已达在架库存上限')
    return
  }
  await cart.update(item.id, { quantity: q })
}

async function removeItem(item: CartItemVO): Promise<void> {
  try {
    await ElMessageBox.confirm(`将《${item.book.title}》移出购物车？`, '移出购物车', {
      confirmButtonText: '移出',
      cancelButtonText: '再想想',
      type: 'warning'
    })
  } catch {
    return
  }
  removingIds.value.add(item.id)
  // A23 行高收起
  window.setTimeout(async () => {
    await cart.remove(item.id)
    removingIds.value.delete(item.id)
  }, 260)
}

async function checkout(): Promise<void> {
  if (!cart.selectedItems.length) {
    ElMessage.warning('请先勾选要购买的图书')
    return
  }
  submitting.value = true
  try {
    const res = await orderApi.create({ cartItemIds: selectedIds.value })
    router.push({
      path: '/checkout',
      query: {
        orderId: res.orderId,
        orderNo: res.orderNo,
        amount: res.totalAmount
      }
    })
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  cart.fetchCart(true)
})
</script>

<template>
  <div class="cart-view container">
    <header class="page-head">
      <h1 class="font-serif">我的书篮</h1>
      <p>挑好的书先放进书篮，随时可以慢慢决定</p>
    </header>

    <EmptyState v-if="!cart.items.length" title="书篮还是空的" desc="去书架上挑几本心仪的好书吧">
      <template #action>
        <router-link class="go-btn" to="/search">去逛逛书海</router-link>
      </template>
    </EmptyState>

    <div v-else class="cart-layout">
      <div class="cart-main">
        <div class="cart-head">
          <label class="check-all">
            <input
              type="checkbox"
              :checked="cart.allSelected"
              @change="cart.toggleAll(checked($event))"
            />
            <span>全选</span>
          </label>
          <span class="col-info">图书信息</span>
          <span class="col-price">单价</span>
          <span class="col-qty">数量</span>
          <span class="col-sub">小计</span>
          <span class="col-op">操作</span>
        </div>

        <transition-group name="row" tag="div" class="cart-list">
          <div
            v-for="item in cart.items"
            v-show="!removingIds.has(item.id)"
            :key="item.id"
            class="cart-row"
            :class="{ leaving: removingIds.has(item.id), checked: item.selected }"
          >
            <label class="cell-check">
              <input
                type="checkbox"
                :checked="item.selected"
                @change="toggleItem(item, checked($event))"
              />
            </label>
            <router-link :to="`/book/${item.bookId}`" class="cell-info">
              <BookCover :src="item.book.cover" :title="item.book.title" />
              <div class="meta">
                <p class="t title-ellipsis">{{ item.book.title }}</p>
                <p class="a">{{ item.book.author }} · {{ item.book.publisher }}</p>
              </div>
            </router-link>
            <div class="cell-price">
              <PriceText :value="item.book.price" size="sm" />
            </div>
            <div class="cell-qty">
              <div class="stepper">
                <button :disabled="item.quantity <= 1" @click="changeQty(item, -1)">−</button>
                <span>{{ item.quantity }}</span>
                <button
                  :disabled="!!item.book.stockSale && item.quantity >= item.book.stockSale"
                  @click="changeQty(item, 1)"
                >
                  +
                </button>
              </div>
            </div>
            <div class="cell-sub">
              <PriceText :value="item.book.price * item.quantity" size="md" />
            </div>
            <div class="cell-op">
              <button @click="removeItem(item)">移出</button>
            </div>
          </div>
        </transition-group>
      </div>

      <aside class="checkout-card">
        <h3 class="font-serif">结算</h3>
        <div class="line">
          <span>已选图书</span>
          <strong>{{ cart.selectedCount }} 本</strong>
        </div>
        <div class="line">
          <span>商品合计</span>
          <PriceText :value="cart.totalAmount" size="md" />
        </div>
        <div class="line tip">
          <span>运费</span>
          <span>到馆自取 免运费</span>
        </div>
        <div class="total-line">
          <span>应付</span>
          <PriceText :value="cart.totalAmount" size="lg" />
        </div>
        <button class="pay-btn" :disabled="submitting" @click="checkout">
          {{ submitting ? '正在生成订单…' : '去结算' }}
        </button>
        <router-link class="continue" to="/search">继续挑选</router-link>
      </aside>
    </div>
  </div>
</template>

<style scoped lang="scss">
.cart-view {
  padding-top: 28px;
  padding-bottom: 40px;
}
.page-head {
  margin-bottom: 22px;
  h1 {
    font-size: 28px;
  }
  p {
    margin-top: 6px;
    font-size: 13px;
    color: var(--c-ink-3);
  }
}
.go-btn {
  display: inline-block;
  padding: 11px 32px;
  border-radius: var(--r-pill);
  background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
  color: #fff;
  font-size: 14px;
  box-shadow: 0 8px 20px rgba(176, 74, 54, 0.3);
  transition: transform 0.2s $ease-out-quint;
  &:hover {
    transform: translateY(-2px);
    color: #fff;
  }
}
.cart-layout {
  display: grid;
  grid-template-columns: 1fr 280px;
  gap: 20px;
  align-items: start;
}
.cart-main {
  background: var(--c-card);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-card);
  overflow: hidden;
}
.cart-head {
  display: grid;
  grid-template-columns: 52px 1fr 110px 130px 110px 70px;
  align-items: center;
  padding: 14px 20px;
  background: var(--c-paper);
  font-size: 12.5px;
  color: var(--c-ink-3);
  border-bottom: 1px solid var(--c-line-soft);
}
.check-all {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}
input[type='checkbox'] {
  appearance: none;
  width: 16px;
  height: 16px;
  border: 1.5px solid var(--c-line);
  border-radius: 4px;
  cursor: pointer;
  position: relative;
  flex: none;
  transition: all 0.18s;
  &:checked {
    background: var(--c-brand);
    border-color: var(--c-brand);
    &::after {
      content: '✓';
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      color: #fff;
      font-size: 11px;
    }
  }
}
.cart-row {
  display: grid;
  grid-template-columns: 52px 1fr 110px 130px 110px 70px;
  align-items: center;
  padding: 18px 20px;
  border-bottom: 1px dashed var(--c-line-soft);
  transition: background 0.2s;
  &:hover,
  &.checked {
    background: var(--c-paper);
  }
}
.cell-check {
  display: flex;
  justify-content: flex-start;
}
.cell-info {
  display: flex;
  gap: 14px;
  min-width: 0;
  :deep(.book-cover) {
    width: 56px;
    height: 76px;
    flex: none;
  }
  .meta {
    min-width: 0;
    .t {
      font-size: 14px;
      font-weight: 600;
      color: var(--c-ink);
      line-height: 1.5;
    }
    .a {
      margin-top: 8px;
      font-size: 12px;
      color: var(--c-ink-3);
    }
  }
}
.cell-qty {
  display: flex;
  justify-content: center;
}
.stepper {
  display: flex;
  align-items: center;
  border: 1px solid var(--c-line);
  border-radius: var(--r-sm);
  overflow: hidden;
  button {
    width: 30px;
    height: 30px;
    color: var(--c-ink-2);
    background: var(--c-paper);
    font-size: 15px;
    transition: all 0.15s;
    &:hover:not(:disabled) {
      background: var(--c-brand-soft);
      color: var(--c-brand);
    }
    &:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }
  }
  span {
    width: 40px;
    text-align: center;
    font-size: 13.5px;
  }
}
.cell-op {
  button {
    font-size: 12.5px;
    color: var(--c-ink-3);
    &:hover {
      color: var(--c-brand);
    }
  }
}
/* A23 删除行收起 */
.row-leave-active {
  transition: all 0.26s $ease-out-quint;
  overflow: hidden;
}
.row-leave-to {
  opacity: 0;
  transform: translateX(24px);
  padding-top: 0 !important;
  padding-bottom: 0 !important;
}
.checkout-card {
  position: sticky;
  top: 124px;
  background: var(--c-card);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-card);
  padding: 22px 20px;
  h3 {
    font-size: 19px;
    margin-bottom: 16px;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--c-line-soft);
  }
}
.line {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: var(--c-ink-2);
  margin-bottom: 12px;
  &.tip {
    color: var(--c-borrow);
    font-size: 12px;
  }
}
.total-line {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 0 18px;
  margin-top: 6px;
  border-top: 1px dashed var(--c-line);
  span {
    font-size: 14px;
    color: var(--c-ink-2);
  }
}
.pay-btn {
  width: 100%;
  height: 46px;
  border-radius: var(--r-pill);
  background: linear-gradient(135deg, var(--c-sale), #bd6620);
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.1em;
  box-shadow: 0 10px 22px rgba(212, 121, 46, 0.32);
  transition: all 0.2s;
  &:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 14px 28px rgba(212, 121, 46, 0.4);
  }
  &:disabled {
    opacity: 0.6;
  }
}
.continue {
  display: block;
  text-align: center;
  margin-top: 14px;
  font-size: 12.5px;
  color: var(--c-ink-3);
  &:hover {
    color: var(--c-brand);
  }
}
@media (max-width: $bp-pc) {
  .cart-layout {
    grid-template-columns: 1fr;
  }
  .checkout-card {
    position: static;
  }
}
@media (max-width: $bp-pad) {
  .cart-head {
    display: none;
  }
  .cart-row {
    grid-template-columns: 36px 1fr auto;
    grid-template-areas:
      'check info sub'
      'check info qty'
      'op op op';
    gap: 8px 10px;
  }
  .cell-check {
    grid-area: check;
  }
  .cell-info {
    grid-area: info;
  }
  .cell-price {
    display: none;
  }
  .cell-qty {
    grid-area: qty;
    justify-content: flex-start;
  }
  .cell-sub {
    grid-area: sub;
    text-align: right;
  }
  .cell-op {
    grid-area: op;
    text-align: right;
    border-top: 1px dashed var(--c-line-soft);
    padding-top: 8px;
  }
}
</style>
