<script setup lang="ts">
// 我的书单：自建书单网格 + 新建 / 删除
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { booklistApi } from '@/api/request/booklist'
import UserSideNav from '@/components/layout/UserSideNav.vue'
import BookCover from '@/components/base/BookCover.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import type { BookListVO } from '@/types'

const lists = ref<BookListVO[]>([])
const loading = ref(true)

async function load(): Promise<void> {
  loading.value = true
  try {
    lists.value = await booklistApi.mine()
  } finally {
    loading.value = false
  }
}

async function create(): Promise<void> {
  try {
    const { value } = await ElMessageBox.prompt('给新书单起一个名字吧', '新建书单', {
      confirmButtonText: '创建',
      cancelButtonText: '取消',
      inputPlaceholder: '如：秋日午后的治愈书单',
      inputValidator: (v?: string) => (v && v.trim() ? true : '书单名不能为空')
    })
    await booklistApi.create({ name: value.trim(), isPublic: true })
    ElMessage.success('书单已创建，去图书详情页把书收进来吧')
    load()
  } catch {
    // 取消
  }
}

async function remove(l: BookListVO): Promise<void> {
  try {
    await ElMessageBox.confirm(`删除书单《${l.name}》？此操作不可恢复`, '删除书单', {
      confirmButtonText: '删除',
      cancelButtonText: '保留',
      type: 'warning'
    })
  } catch {
    return
  }
  await booklistApi.remove(l.id)
  ElMessage.success('书单已删除')
  load()
}

onMounted(load)
</script>

<template>
  <div class="user-page container">
    <UserSideNav />

    <main class="content">
      <header class="page-head">
        <div>
          <h1 class="font-serif">我的书单</h1>
          <p>把想读的、爱的、想推荐的书，一份份收好</p>
        </div>
        <button class="create-btn" @click="create">＋ 新建书单</button>
      </header>

      <div v-if="loading" class="tip">正在整理你的书单…</div>

      <EmptyState v-else-if="!lists.length" title="还没有创建过书单" desc="把同一种心情的书收在一起，以后再来翻阅">
        <template #action>
          <button class="go" @click="create">＋ 创建第一个书单</button>
        </template>
      </EmptyState>

      <div v-else class="list-grid">
        <article v-for="l in lists" :key="l.id" class="list-card">
          <div class="covers">
            <template v-if="l.items?.length">
              <BookCover
                v-for="(it, i) in l.items.slice(0, 3)"
                :key="it.bookId"
                :src="it.book?.cover"
                :title="it.book?.title ?? ''"
                :class="`c${i}`"
              />
            </template>
            <span v-else class="blank-covers font-serif">书单</span>
          </div>
          <div class="lc-body">
            <h3 class="ellipsis-1">{{ l.name }}</h3>
            <p class="desc ellipsis-2">{{ l.description || '这位主人很懒，还没有写下介绍' }}</p>
            <div class="lc-foot">
              <span>{{ l.itemCount ?? l.items?.length ?? 0 }} 本</span>
              <span>·</span>
              <span>{{ l.collectCount }} 人收藏</span>
              <span class="spacer"></span>
              <button class="del" @click="remove(l)">删除</button>
            </div>
          </div>
        </article>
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
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 20px;
  h1 {
    font-size: 26px;
  }
  p {
    margin-top: 6px;
    font-size: 12.5px;
    color: var(--c-ink-3);
  }
}
.create-btn {
  padding: 10px 24px;
  border-radius: var(--r-pill);
  background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
  color: #fff;
  font-size: 13.5px;
  font-weight: 600;
  box-shadow: 0 8px 18px rgba(176, 74, 54, 0.28);
  transition: transform 0.2s $ease-out-quint;
  &:hover {
    transform: translateY(-2px);
  }
}
.tip {
  padding: 60px 0;
  text-align: center;
  color: var(--c-ink-3);
  font-size: 13.5px;
}
.go {
  padding: 10px 30px;
  border-radius: var(--r-pill);
  background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
  color: #fff;
  font-size: 13.5px;
}
.list-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
.list-card {
  background: var(--c-card);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-card);
  overflow: hidden;
  cursor: default;
  transition: transform 0.25s $ease-out-quint, box-shadow 0.25s;
  animation: sg-fade-up 0.45s $ease-out-quint both;
  &:hover {
    transform: translateY(-5px);
    box-shadow: 0 16px 32px rgba(43, 37, 32, 0.12);
  }
}
.covers {
  position: relative;
  height: 120px;
  background: linear-gradient(135deg, #f0e4cc, #e7d8ba);
  padding: 16px 18px;
  :deep(.book-cover) {
    position: absolute;
    width: 62px;
    height: 86px;
    box-shadow: 0 6px 14px rgba(43, 37, 32, 0.2);
    border-radius: 3px 5px 5px 3px;
    transition: transform 0.3s $ease-out-quint;
    &.c0 {
      left: 24px;
      bottom: 12px;
      transform: rotate(-7deg);
      z-index: 1;
    }
    &.c1 {
      left: calc(50% - 31px);
      bottom: 18px;
      z-index: 2;
    }
    &.c2 {
      right: 24px;
      bottom: 12px;
      transform: rotate(7deg);
      z-index: 1;
    }
  }
  .list-card:hover :deep(.c0) {
    transform: rotate(-11deg) translateY(-3px);
  }
  .list-card:hover :deep(.c2) {
    transform: rotate(11deg) translateY(-3px);
  }
}
.blank-covers {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 20px;
  color: rgba(140, 55, 38, 0.4);
  letter-spacing: 0.4em;
  padding-left: 0.4em;
}
.lc-body {
  padding: 14px 16px 16px;
  h3 {
    font-size: 15px;
    color: var(--c-ink);
  }
  .desc {
    margin-top: 7px;
    font-size: 12.5px;
    line-height: 1.6;
    color: var(--c-ink-3);
    min-height: 40px;
  }
}
.lc-foot {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 10px;
  font-size: 11.5px;
  color: var(--c-ink-3);
  .spacer {
    flex: 1;
  }
  .del {
    font-size: 11.5px;
    color: var(--c-ink-3);
    &:hover {
      color: var(--c-brand);
    }
  }
}
@media (max-width: $bp-pc) {
  .list-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: $bp-pad) {
  .user-page {
    grid-template-columns: 1fr;
  }
  .list-grid {
    grid-template-columns: 1fr;
  }
}
</style>
