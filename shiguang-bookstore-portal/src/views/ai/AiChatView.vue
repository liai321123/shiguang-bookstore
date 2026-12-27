<script setup lang="ts">
// AI 书童全屏页：三栏布局（左 260 历史会话 / 中 AiChatPanel / 右 300 推荐汇总）
// 空对话时右侧展示 4 张场景引导卡；平板以下左右栏折叠
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { aiApi } from '@/api/request/ai'
import { useUserStore } from '@/stores/user'
import type { AiSessionVO } from '@/types'
import AiChatPanel from '@/components/business/AiChatPanel.vue'

const router = useRouter()
const userStore = useUserStore()

const sessions = ref<AiSessionVO[]>([])
const activeId = ref('')
const loadingSessions = ref(false)

// 空对话场景引导卡
const guides = [
  { icon: '📖', title: '问借阅规则', desc: '一次能借几本？逾期怎么办？书童都清楚。', q: '借阅规则' },
  { icon: '✨', title: '按口味挑书', desc: '告诉它你的喜好，为你挑一本对味的书。', q: '推荐一本书' },
  { icon: '📦', title: '查库存', desc: '想借的书还有没有？问一句就知道。', q: '查询库存' },
  { icon: '🔍', title: '帮我找书', desc: '只记得大概内容？描述一下，书童帮你找。', q: '帮我找书' }
]

async function loadSessions(): Promise<void> {
  if (!userStore.isLoggedIn) return
  loadingSessions.value = true
  try {
    sessions.value = await aiApi.getSessions()
    if (sessions.value.length && !activeId.value) activeId.value = sessions.value[0].id
  } catch {
    sessions.value = []
  } finally {
    loadingSessions.value = false
  }
}

async function newSession(): Promise<void> {
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录后再与 AI 书童对话')
    router.push({ path: '/auth/login', query: { redirect: '/ai/chat' } })
    return
  }
  try {
    const s = await aiApi.createSession('新对话')
    sessions.value.unshift({ ...s, updateTime: s.createTime })
    activeId.value = s.id
  } catch {
    ElMessage.error('创建会话失败，请稍后再试')
  }
}

function pick(id: string): void {
  activeId.value = id
}

function fmtTime(t: string): string {
  if (!t) return ''
  return t.slice(5, 16).replace('T', ' ')
}

onMounted(loadSessions)
</script>

<template>
  <div class="container ai-view">
    <!-- 页头 -->
    <header class="ai-hero">
      <h1 class="font-serif">AI 书童 · 小光</h1>
      <p>懂借阅规则，更懂你的口味 —— 随时问它挑书、查库存、聊阅读</p>
    </header>

    <div class="ai-grid">
      <!-- 左栏：历史会话 -->
      <aside class="ai-side">
        <button class="new-btn" @click="newSession">✎ 开启新对话</button>
        <p class="side-label">历史会话</p>
        <div v-if="loadingSessions" class="side-empty">载入中…</div>
        <div v-else-if="!sessions.length" class="side-empty">
          {{ userStore.isLoggedIn ? '还没有会话，来聊第一句吧' : '登录后可保存对话记录' }}
        </div>
        <button
          v-for="s in sessions"
          :key="s.id"
          class="sess-item"
          :class="{ active: s.id === activeId }"
          @click="pick(s.id)"
        >
          <span class="sess-title ellipsis-1">{{ s.title || '未命名对话' }}</span>
          <span class="sess-time">{{ fmtTime(s.updateTime || s.createTime) }}</span>
        </button>
      </aside>

      <!-- 中栏：对话面板 -->
      <main class="ai-main">
        <AiChatPanel mode="page" />
      </main>

      <!-- 右栏：场景引导 / 说明 -->
      <aside class="ai-right">
        <p class="side-label">书童能做什么</p>
        <div class="guide-list">
          <div v-for="g in guides" :key="g.title" class="guide-card">
            <span class="g-icon">{{ g.icon }}</span>
            <p class="g-title font-serif">{{ g.title }}</p>
            <p class="g-desc">{{ g.desc }}</p>
          </div>
        </div>
        <p class="ai-note">AI 生成内容仅供参考<br>借阅与库存以书店实际为准</p>
      </aside>
    </div>
  </div>
</template>

<style scoped lang="scss">
.ai-view {
  padding: 28px 0 56px;
}

.ai-hero {
  margin-bottom: 22px;
  h1 {
    font-size: 30px;
    color: var(--c-ink);
    letter-spacing: 0.04em;
  }
  p {
    margin-top: 6px;
    font-size: 13.5px;
    color: var(--c-ink-3);
  }
}

.ai-grid {
  display: grid;
  grid-template-columns: 260px 1fr 300px;
  gap: 18px;
  align-items: start;
}

.side-label {
  font-size: 12px;
  color: var(--c-ink-3);
  letter-spacing: 0.1em;
  margin: 14px 0 8px;
}

.ai-side,
.ai-right {
  position: sticky;
  top: 124px;
}

.new-btn {
  width: 100%;
  padding: 11px 0;
  border-radius: var(--r-md);
  font-size: 13.5px;
  color: #fff;
  background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
  box-shadow: var(--sh-card);
  transition: transform 0.2s $ease-out-quint, box-shadow 0.2s;
  &:hover {
    transform: translateY(-2px);
    box-shadow: var(--sh-pop);
  }
}

.side-empty {
  padding: 18px 10px;
  font-size: 12.5px;
  color: var(--c-ink-3);
  line-height: 1.8;
  text-align: center;
}

.sess-item {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 10px 12px;
  border-radius: var(--r-sm);
  text-align: left;
  border: 1px solid transparent;
  transition: background 0.18s, border-color 0.18s;
  &:hover {
    background: var(--c-card);
  }
  &.active {
    background: var(--c-card);
    border-color: var(--c-line-soft);
    box-shadow: var(--sh-card);
    .sess-title {
      color: var(--c-brand);
    }
  }
}
.sess-title {
  font-size: 13px;
  color: var(--c-ink);
}
.sess-time {
  font-size: 11px;
  color: var(--c-ink-3);
}

.ai-main {
  min-width: 0;
}

.guide-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.guide-card {
  padding: 14px;
  border-radius: var(--r-md);
  background: var(--c-card);
  border: 1px solid var(--c-line-soft);
  box-shadow: var(--sh-card);
  transition: transform 0.25s $ease-out-quint, box-shadow 0.25s;
  &:hover {
    transform: translateY(-3px);
    box-shadow: var(--sh-pop);
  }
}
.g-icon {
  font-size: 20px;
}
.g-title {
  margin-top: 6px;
  font-size: 14.5px;
  color: var(--c-ink);
}
.g-desc {
  margin-top: 4px;
  font-size: 12px;
  color: var(--c-ink-3);
  line-height: 1.7;
}

.ai-note {
  margin-top: 16px;
  padding: 12px;
  border-radius: var(--r-sm);
  background: rgba(194, 160, 97, 0.1);
  font-size: 11.5px;
  color: var(--c-ink-3);
  line-height: 1.8;
  text-align: center;
}

@media (max-width: $bp-pc) {
  .ai-grid {
    grid-template-columns: 220px 1fr;
  }
  .ai-right {
    display: none;
  }
}
@media (max-width: $bp-pad) {
  .ai-grid {
    grid-template-columns: 1fr;
  }
  .ai-side {
    position: static;
    order: 2;
  }
  .ai-main {
    order: 1;
  }
}
</style>
