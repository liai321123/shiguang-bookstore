<script setup lang="ts">
// 消息中心：类型筛选 + 未读朱砂点 + 点击展开并已读 + 全部已读
import { computed, onMounted, ref } from 'vue'
import { notificationApi } from '@/api/request/notification'
import { NOTIFICATION_TYPE_LABEL, type NotificationType } from '@/types/enums'
import UserSideNav from '@/components/layout/UserSideNav.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import type { NotificationVO } from '@/types'

type Filter = NotificationType | ''
const filter = ref<Filter>('')
const list = ref<NotificationVO[]>([])
const total = ref(0)
const page = ref(1)
const PAGE_SIZE = 10
const loading = ref(true)
const expanded = ref<Set<string>>(new Set())

const filters: { v: Filter; label: string; icon: string }[] = [
  { v: '', label: '全部', icon: '✉' },
  { v: 'DUE', label: '临期提醒', icon: '⏳' },
  { v: 'ARRIVAL', label: '预约到书', icon: '📬' },
  { v: 'BOOKSET', label: '书集推荐', icon: '📜' },
  { v: 'SYSTEM', label: '系统通知', icon: '⚙' }
]

const unreadCount = computed(() => list.value.filter((n) => !n.isRead).length)

const iconOf = (t: string): string => filters.find((f) => f.v === t)?.icon ?? '🔔'

async function load(): Promise<void> {
  loading.value = true
  try {
    const res = await notificationApi.getList({
      type: filter.value || undefined,
      page: page.value,
      pageSize: PAGE_SIZE
    })
    list.value = res.list
    total.value = res.total
  } finally {
    loading.value = false
  }
}

function switchFilter(v: Filter): void {
  filter.value = v
  page.value = 1
  load()
}

async function open(n: NotificationVO): Promise<void> {
  if (expanded.value.has(n.id)) {
    expanded.value.delete(n.id)
    return
  }
  expanded.value.add(n.id)
  if (!n.isRead) {
    n.isRead = true
    try {
      await notificationApi.read(n.id)
    } catch {
      // 标记失败不阻塞展开
    }
  }
}

async function readAll(): Promise<void> {
  await notificationApi.readAll()
  list.value.forEach((n) => (n.isRead = true))
}

onMounted(load)
</script>

<template>
  <div class="user-page container">
    <UserSideNav />

    <main class="content">
      <header class="page-head">
        <h1 class="font-serif">消息中心</h1>
        <p>书斋的来信都收在这儿：临期、到书与专属书集</p>
      </header>

      <div class="toolbar">
        <div class="filters">
          <button
            v-for="f in filters"
            :key="f.v"
            class="f-btn"
            :class="{ on: filter === f.v }"
            @click="switchFilter(f.v)"
          >
            <span class="fi">{{ f.icon }}</span>{{ f.label }}
          </button>
        </div>
        <button v-if="unreadCount" class="read-all" @click="readAll">全部标为已读</button>
      </div>

      <div v-if="loading" class="tip">正在取来你的信件…</div>
      <EmptyState v-else-if="!list.length" title="暂无消息" desc="有临期提醒或预约到书时，会第一时间通知你" />

      <ul v-else class="msg-list">
        <li
          v-for="n in list"
          :key="n.id"
          class="msg"
          :class="{ unread: !n.isRead, open: expanded.has(n.id) }"
          @click="open(n)"
        >
          <span class="m-icon" :class="`t-${n.type.toLowerCase()}`">{{ iconOf(n.type) }}</span>
          <div class="m-body">
            <div class="m-top">
              <span class="m-type">{{ NOTIFICATION_TYPE_LABEL[n.type as NotificationType] ?? n.type }}</span>
              <span class="m-title">{{ n.title }}</span>
              <span v-if="!n.isRead" class="dot"></span>
              <span class="m-time">{{ n.createTime?.slice(0, 16).replace('T', ' ') }}</span>
            </div>
            <p v-show="expanded.has(n.id)" class="m-content">{{ n.content }}</p>
          </div>
          <span class="m-arrow">{{ expanded.has(n.id) ? '⌃' : '⌄' }}</span>
        </li>
      </ul>

      <div v-if="total > PAGE_SIZE" class="pager">
        <button :disabled="page <= 1" @click="page--; load()">上一页</button>
        <span>{{ page }} / {{ Math.ceil(total / PAGE_SIZE) }}</span>
        <button :disabled="page * PAGE_SIZE >= total" @click="page++; load()">下一页</button>
      </div>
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
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.filters {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.f-btn {
  padding: 8px 16px;
  border-radius: var(--r-pill);
  border: 1px solid var(--c-line);
  background: var(--c-card);
  font-size: 12.5px;
  color: var(--c-ink-2);
  transition: all 0.18s;
  .fi {
    margin-right: 5px;
  }
  &.on {
    border-color: transparent;
    background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
    color: #fff;
    font-weight: 600;
    box-shadow: 0 5px 12px rgba(176, 74, 54, 0.26);
  }
}
.read-all {
  font-size: 12.5px;
  color: var(--c-brand);
  &:hover {
    text-decoration: underline;
  }
}
.tip {
  padding: 60px 0;
  text-align: center;
  color: var(--c-ink-3);
  font-size: 13.5px;
}
.msg-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.msg {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  background: var(--c-card);
  border-radius: var(--r-md);
  box-shadow: var(--sh-card);
  border: 1px solid transparent;
  padding: 15px 18px;
  cursor: pointer;
  transition: all 0.2s;
  &:hover {
    border-color: var(--c-line-soft);
    transform: translateX(2px);
  }
  &.unread {
    border-left: 3px solid var(--c-brand);
    background: linear-gradient(90deg, rgba(176, 74, 54, 0.05), var(--c-card) 18%);
  }
  &.open {
    box-shadow: 0 8px 22px rgba(43, 37, 32, 0.09);
  }
}
.m-icon {
  width: 38px;
  height: 38px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--c-paper-deep);
  font-size: 16px;
  &.t-due {
    background: rgba(212, 121, 46, 0.14);
  }
  &.t-arrival {
    background: rgba(62, 142, 100, 0.14);
  }
  &.t-bookset {
    background: rgba(194, 160, 97, 0.18);
  }
}
.m-body {
  flex: 1;
  min-width: 0;
}
.m-top {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.m-type {
  font-size: 11px;
  padding: 2px 9px;
  border-radius: var(--r-pill);
  background: var(--c-paper-deep);
  color: var(--c-ink-3);
}
.m-title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--c-ink);
}
.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--c-brand);
  box-shadow: 0 0 0 3px rgba(176, 74, 54, 0.18);
  animation: sg-breathe 2.2s ease-in-out infinite;
}
.m-time {
  margin-left: auto;
  font-size: 11.5px;
  color: var(--c-ink-3);
  font-variant-numeric: tabular-nums;
}
.m-content {
  margin-top: 9px;
  font-size: 13px;
  line-height: 1.75;
  color: var(--c-ink-2);
  animation: sg-fade-up 0.3s $ease-out-quint both;
}
.m-arrow {
  color: var(--c-ink-3);
  font-size: 12px;
  padding-top: 2px;
}
.pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-top: 22px;
  font-size: 13px;
  color: var(--c-ink-3);
  button {
    padding: 7px 18px;
    border-radius: var(--r-pill);
    border: 1px solid var(--c-line);
    background: var(--c-card);
    font-size: 12.5px;
    &:disabled {
      opacity: 0.4;
    }
  }
}
@media (max-width: $bp-pad) {
  .user-page {
    grid-template-columns: 1fr;
  }
  .m-time {
    margin-left: 0;
    width: 100%;
  }
}
</style>
