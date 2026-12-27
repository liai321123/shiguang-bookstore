<script setup lang="ts">
// 我的借阅：在借（含逾期）/ 历史 / 预约 三 Tab；续借、还书、取消预约
import { computed, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { borrowApi, reservationApi } from '@/api/request/borrow'
import {
  BORROW_STATUS_LABEL,
  RESERVATION_STATUS_LABEL,
  RESERVATION_TYPE_LABEL,
  type BorrowStatus
} from '@/types/enums'
import UserSideNav from '@/components/layout/UserSideNav.vue'
import BookCover from '@/components/base/BookCover.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import type { BorrowRules, BorrowVO, ReservationVO } from '@/types'

type Tab = 'current' | 'history' | 'reserve'
const tab = ref<Tab>('current')
const loading = ref(true)

const allBorrows = ref<BorrowVO[]>([])
const reservations = ref<ReservationVO[]>([])
const rules = ref<BorrowRules>({ limit: 5, borrowDays: 30, renewCount: 1, renewDays: 15, finePerDay: 0.5 })

const currentList = computed(() =>
  allBorrows.value.filter((b) => b.status === 'BORROWING' || b.status === 'OVERDUE')
)
const historyList = computed(() =>
  allBorrows.value.filter((b) => b.status === 'RETURNED' || b.status === 'LOST')
)

function isOverdue(b: BorrowVO): boolean {
  if (b.status === 'OVERDUE') return true
  return b.status === 'BORROWING' && !!b.dueDate && new Date(b.dueDate).getTime() < Date.now()
}

function daysLeft(b: BorrowVO): number {
  if (!b.dueDate) return 0
  return Math.ceil((new Date(b.dueDate).getTime() - Date.now()) / 86400000)
}

function canRenew(b: BorrowVO): boolean {
  return b.status === 'BORROWING' && b.renewCount < rules.value.renewCount
}

async function renew(b: BorrowVO): Promise<void> {
  await borrowApi.renewBook(b.id)
  ElMessage.success(`续借成功，可再读 ${rules.value.renewDays} 天`)
  loadBorrows()
}

async function returnBook(b: BorrowVO): Promise<void> {
  try {
    await ElMessageBox.confirm(`确认归还《${b.book.title}》吗？`, '归还图书', {
      confirmButtonText: '确认归还',
      cancelButtonText: '再读几天',
      type: 'success'
    })
  } catch {
    return
  }
  await borrowApi.returnBook(b.id)
  ElMessage.success('归还成功，期待与你的下一段书缘')
  loadBorrows()
}

async function cancelReserve(r: ReservationVO): Promise<void> {
  try {
    await ElMessageBox.confirm('取消这条预约吗？', '取消预约', {
      confirmButtonText: '取消预约',
      cancelButtonText: '保留',
      type: 'warning'
    })
  } catch {
    return
  }
  await reservationApi.cancel(r.id)
  ElMessage.success('预约已取消')
  loadReservations()
}

async function loadBorrows(): Promise<void> {
  allBorrows.value = await borrowApi.getBorrows()
}
async function loadReservations(): Promise<void> {
  reservations.value = await reservationApi.getList()
}

function switchTab(t: Tab): void {
  tab.value = t
}

onMounted(async () => {
  try {
    const [, r] = await Promise.all([loadBorrows(), borrowApi.getRules().then((x) => x).catch(() => null)])
    if (r) rules.value = r
    await loadReservations()
  } finally {
    loading.value = false
  }
})

const statusLabel = (s: string): string => BORROW_STATUS_LABEL[s as BorrowStatus] ?? s
</script>

<template>
  <div class="user-page container">
    <UserSideNav />

    <main class="content">
      <header class="page-head">
        <h1 class="font-serif">我的借阅</h1>
        <p>
          借阅额度 {{ rules.limit }} 本 · 借期 {{ rules.borrowDays }} 天 · 可续借 {{ rules.renewCount }} 次
          · 逾期 {{ rules.finePerDay }} 元/天
        </p>
      </header>

      <div class="tabs">
        <button :class="{ on: tab === 'current' }" @click="switchTab('current')">
          在借 <em>{{ currentList.length }}</em>
        </button>
        <button :class="{ on: tab === 'history' }" @click="switchTab('history')">
          历史 <em>{{ historyList.length }}</em>
        </button>
        <button :class="{ on: tab === 'reserve' }" @click="switchTab('reserve')">
          预约 <em>{{ reservations.length }}</em>
        </button>
      </div>

      <div v-if="loading" class="tip">正在整理你的借阅记录…</div>

      <!-- 在借 -->
      <template v-else-if="tab === 'current'">
        <EmptyState v-if="!currentList.length" title="手边没有在借的书" desc="去书架挑一本，让阅读开始吧">
          <template #action>
            <router-link class="go" to="/search">去找书</router-link>
          </template>
        </EmptyState>
        <article
          v-for="b in currentList"
          :key="b.id"
          class="borrow-card"
          :class="{ overdue: isOverdue(b) }"
        >
          <router-link :to="`/book/${b.bookId}`" class="cover-wrap">
            <BookCover :src="b.book.cover" :title="b.book.title" />
          </router-link>
          <div class="b-main">
            <router-link :to="`/book/${b.bookId}`" class="b-title">{{ b.book.title }}</router-link>
            <p class="b-meta">{{ b.book.author }} · {{ b.borrowDate?.slice(0, 10) }} 借出</p>
            <div class="b-dates">
              <span>应还 <strong>{{ b.dueDate?.slice(0, 10) }}</strong></span>
              <span v-if="b.renewCount" class="renewed">已续借 {{ b.renewCount }} 次</span>
              <span v-if="isOverdue(b)" class="fine">
                逾期罚金 ¥{{ b.fine?.toFixed(2) ?? '0.00' }}
              </span>
              <span v-else class="left" :class="{ soon: daysLeft(b) <= 3 }">
                {{ daysLeft(b) < 0 ? '已逾期' : `剩余 ${daysLeft(b)} 天` }}
              </span>
            </div>
          </div>
          <div class="b-side">
            <span class="status" :class="isOverdue(b) ? 'st-overdue' : 'st-normal'">
              {{ isOverdue(b) ? '已逾期' : statusLabel(b.status) }}
            </span>
            <div class="btns">
              <button class="btn ghost" :disabled="!canRenew(b)" @click="renew(b)">
                {{ b.renewCount >= rules.renewCount ? '已用续借' : `续借 ${rules.renewDays} 天` }}
              </button>
              <button class="btn primary" @click="returnBook(b)">归还</button>
            </div>
          </div>
        </article>
      </template>

      <!-- 历史 -->
      <template v-else-if="tab === 'history'">
        <EmptyState v-if="!historyList.length" title="还没有借阅历史" desc="读过的每一本书都会留在这里" />
        <article v-for="b in historyList" :key="b.id" class="borrow-card history">
          <router-link :to="`/book/${b.bookId}`" class="cover-wrap">
            <BookCover :src="b.book.cover" :title="b.book.title" />
          </router-link>
          <div class="b-main">
            <router-link :to="`/book/${b.bookId}`" class="b-title">{{ b.book.title }}</router-link>
            <p class="b-meta">
              {{ b.borrowDate?.slice(0, 10) }} 借 · {{ b.returnDate?.slice(0, 10) ?? '—' }} 还
            </p>
            <p v-if="b.fine > 0" class="fine">产生罚金 ¥{{ b.fine.toFixed(2) }}</p>
          </div>
          <div class="b-side">
            <span class="status st-done">{{ statusLabel(b.status) }}</span>
          </div>
        </article>
      </template>

      <!-- 预约 -->
      <template v-else>
        <EmptyState v-if="!reservations.length" title="没有预约记录" desc="想借的书被借走时，可以在详情页预约到馆" />
        <article v-for="r in reservations" :key="r.id" class="reserve-card">
          <div class="rs-icon">{{ r.type === 'BORROW' ? '📖' : '📦' }}</div>
          <div class="rs-main">
            <p class="rs-title">
              <router-link v-if="r.book" :to="`/book/${r.bookId}`">{{ r.book.title }}</router-link>
              <span v-else>图书 {{ r.bookId }}</span>
            </p>
            <p class="rs-meta">
              {{ RESERVATION_TYPE_LABEL[r.type as 'BORROW' | 'PURCHASE'] ?? r.type }}
              · {{ r.createTime?.slice(0, 10) }} 提交
              <template v-if="r.queueNo"> · 排队第 {{ r.queueNo }} 位</template>
            </p>
          </div>
          <div class="rs-side">
            <span class="status" :class="`rs-${r.status.toLowerCase()}`">
              {{ RESERVATION_STATUS_LABEL[r.status as 'WAITING'] ?? r.status }}
            </span>
            <button
              v-if="r.status === 'WAITING'"
              class="btn ghost sm"
              @click="cancelReserve(r)"
            >
              取消预约
            </button>
          </div>
        </article>
      </template>
    </main>
  </div>
</template>

<style scoped lang="scss">
.user-page {
  display: grid;
  grid-template-columns: 220px 1fr;
  gap: 20px;
  padding-top: 26px;
  padding-bottom: 44px;
  align-items: start;
}
.page-head {
  margin-bottom: 18px;
  h1 {
    font-size: 26px;
  }
  p {
    margin-top: 6px;
    font-size: 12.5px;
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
  width: fit-content;
  button {
    padding: 9px 22px;
    border-radius: var(--r-pill);
    font-size: 13.5px;
    color: var(--c-ink-3);
    transition: all 0.2s;
    em {
      font-style: normal;
      font-size: 11.5px;
      margin-left: 3px;
      opacity: 0.8;
    }
    &.on {
      background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
      color: #fff;
      font-weight: 600;
      box-shadow: 0 5px 12px rgba(176, 74, 54, 0.28);
    }
  }
}
.tip {
  padding: 60px 0;
  text-align: center;
  color: var(--c-ink-3);
  font-size: 13.5px;
}
.go {
  display: inline-block;
  padding: 10px 30px;
  border-radius: var(--r-pill);
  background: linear-gradient(135deg, var(--c-borrow), #2f6f4f);
  color: #fff;
  font-size: 13.5px;
}
.borrow-card,
.reserve-card {
  display: flex;
  align-items: center;
  gap: 18px;
  background: var(--c-card);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-card);
  padding: 16px 20px;
  margin-bottom: 14px;
  animation: sg-fade-up 0.4s $ease-out-quint both;
  border: 1.5px solid transparent;
  &.overdue {
    border-color: rgba(176, 74, 54, 0.45);
    background: linear-gradient(90deg, rgba(176, 74, 54, 0.06), var(--c-card) 40%);
  }
}
.cover-wrap {
  flex: none;
  :deep(.book-cover) {
    width: 58px;
    height: 80px;
  }
}
.b-main {
  flex: 1;
  min-width: 0;
}
.b-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--c-ink);
  &:hover {
    color: var(--c-brand);
  }
}
.b-meta {
  margin-top: 6px;
  font-size: 12.5px;
  color: var(--c-ink-3);
}
.b-dates {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 10px;
  font-size: 12.5px;
  color: var(--c-ink-2);
  strong {
    color: var(--c-ink);
    font-variant-numeric: tabular-nums;
  }
  .renewed {
    color: var(--c-gold-deep);
  }
  .left {
    color: var(--c-borrow);
    font-weight: 600;
    &.soon {
      color: var(--c-sale);
    }
  }
  .fine {
    color: var(--c-brand);
    font-weight: 600;
  }
}
.b-side {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
}
.status {
  font-size: 12.5px;
  font-weight: 600;
  padding: 3px 12px;
  border-radius: var(--r-pill);
  background: var(--c-brand-soft);
  color: var(--c-brand);
  &.st-overdue {
    background: rgba(176, 74, 54, 0.12);
    color: var(--c-brand);
  }
  &.st-done {
    background: rgba(62, 142, 100, 0.12);
    color: var(--c-borrow);
  }
}
.btns {
  display: flex;
  gap: 8px;
}
.btn {
  padding: 8px 18px;
  border-radius: var(--r-pill);
  font-size: 12.5px;
  transition: all 0.18s;
  &.sm {
    padding: 6px 14px;
  }
  &.ghost {
    border: 1px solid var(--c-line);
    color: var(--c-ink-2);
    background: var(--c-card);
    &:hover:not(:disabled) {
      border-color: var(--c-brand);
      color: var(--c-brand);
    }
  }
  &.primary {
    background: linear-gradient(135deg, var(--c-borrow), #2f6f4f);
    color: #fff;
    font-weight: 600;
    &:hover {
      transform: translateY(-2px);
    }
  }
  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}
.reserve-card {
  .rs-icon {
    font-size: 26px;
    width: 48px;
    height: 48px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--c-paper-deep);
    flex: none;
  }
  .rs-main {
    flex: 1;
  }
  .rs-title {
    font-size: 14.5px;
    font-weight: 600;
    a:hover {
      color: var(--c-brand);
    }
  }
  .rs-meta {
    margin-top: 6px;
    font-size: 12.5px;
    color: var(--c-ink-3);
  }
  .rs-side {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 10px;
  }
  .rs-waiting {
    background: rgba(212, 121, 46, 0.12);
    color: var(--c-sale);
  }
  .rs-arrived {
    background: rgba(62, 142, 100, 0.12);
    color: var(--c-borrow);
  }
  .rs-done,
  .rs-cancelled,
  .rs-expired {
    background: var(--c-paper-deep);
    color: var(--c-ink-3);
  }
}
@media (max-width: $bp-pad) {
  .user-page {
    grid-template-columns: 1fr;
  }
  .borrow-card,
  .reserve-card {
    flex-wrap: wrap;
  }
  .b-side,
  .rs-side {
    width: 100%;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}
</style>
