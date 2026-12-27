<script setup lang="ts">
// AI 书童对话面板：float（浮层 380×580）/ page（整页嵌入）两种模式
// M1 非流式接口 + 打字机逐字呈现，快捷 chips，推荐书卡片
import { ref, computed, nextTick, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { aiApi } from '@/api/request/ai'
import { useUserStore } from '@/stores/user'
import { useTyped } from '@/composables/useTyped'
import type { AiRecommendedBook } from '@/types'
import BookCover from '@/components/base/BookCover.vue'
import PriceText from '@/components/base/PriceText.vue'

const props = withDefaults(defineProps<{ mode?: 'float' | 'page' }>(), { mode: 'float' })
const emit = defineEmits<{ close: [] }>()
const router = useRouter()
const userStore = useUserStore()

interface UiMessage {
  role: 'user' | 'assistant'
  content: string
  books?: AiRecommendedBook[]
  typing?: boolean
}

const WELCOME =
  '你好呀，我是时光书店的 AI 书童小光 ✦ 可以问我借阅规则、帮你按口味挑书，也可以查询某本书还有没有库存。今天想读点什么？'

const messages = ref<UiMessage[]>([])
const input = ref('')
const sending = ref(false)
const sessionId = ref('')
const listRef = ref<HTMLElement | null>()
const typed = useTyped(24)

const chips = ['📖 借阅规则', '✨ 推荐一本书', '📦 查询库存', '🔍 帮我找书']

const canSend = computed(() => input.value.trim() && !sending.value)

onMounted(() => {
  messages.value.push({ role: 'assistant', content: WELCOME })
})

function scrollBottom(): void {
  nextTick(() => {
    const el = listRef.value
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  })
}

async function ask(text: string): Promise<void> {
  const content = text.trim()
  if (!content || sending.value) return
  if (!userStore.isLoggedIn) {
    ElMessage.warning('请先登录后再与 AI 书童对话')
    router.push({ path: '/auth/login', query: { redirect: '/ai/chat' } })
    return
  }
  input.value = ''
  messages.value.push({ role: 'user', content })
  const aiMsg: UiMessage = { role: 'assistant', content: '', typing: true }
  messages.value.push(aiMsg)
  sending.value = true
  scrollBottom()
  try {
    const res = await aiApi.ask({ content })
    sessionId.value = res.sessionId
    aiMsg.books = res.books
    scrollBottom()
    await typed.type(res.content)
    aiMsg.content = typed.output.value
    aiMsg.typing = false
    scrollBottom()
  } catch {
    aiMsg.content = '书童打了个盹儿…请稍后再试一次。'
    aiMsg.typing = false
  } finally {
    sending.value = false
  }
}

function goBook(id: string | number): void {
  if (props.mode === 'float') emit('close')
  router.push(`/book/${id}`)
}

function goPage(): void {
  emit('close')
  router.push('/ai/chat')
}
</script>

<template>
  <div class="ai-panel" :class="`is-${mode}`">
    <!-- 头部 -->
    <div class="ap-head">
      <div class="ap-title">
        <span class="ap-avatar">✦</span>
        <div>
          <p class="t font-serif">AI 书童 · 小光</p>
          <p class="s"><i class="dot"></i>在线 · 懂借阅规则，更懂你的口味</p>
        </div>
      </div>
      <div class="ap-tools">
        <button v-if="mode === 'float'" class="tool" title="进入完整对话页" @click="goPage">⤢</button>
        <button v-if="mode === 'float'" class="tool" title="收起" @click="emit('close')">✕</button>
      </div>
    </div>

    <!-- 消息区 -->
    <div ref="listRef" class="ap-body">
      <div v-for="(m, i) in messages" :key="i" class="msg-row" :class="m.role">
        <span v-if="m.role === 'assistant'" class="msg-avatar">✦</span>
        <div class="bubble">
          <template v-if="m.role === 'assistant' && m.typing && i === messages.length - 1">
            <span v-if="typed.output.value">{{ typed.output.value }}</span>
            <span v-else class="thinking">正在翻找书架<span class="dots"><i>.</i><i>.</i><i>.</i></span></span>
            <span v-if="typed.typing.value" class="caret">▌</span>
          </template>
          <template v-else>{{ m.content }}</template>

          <div v-if="m.books?.length" class="rec-list">
            <p class="rec-tip" v-if="i === messages.length - 1">为你找到这些书：</p>
            <div
              v-for="rb in m.books"
              :key="rb.bookId"
              class="rec-card"
              @click="goBook(rb.book.id)"
            >
              <span class="rec-cover"><BookCover :src="rb.book.cover" :title="rb.book.title" /></span>
              <span class="rec-meta">
                <span class="rec-name ellipsis-2">{{ rb.book.title }}</span>
                <span class="rec-author">{{ rb.book.author }}</span>
                <span class="rec-reason ellipsis-1">{{ rb.reason }}</span>
                <span class="rec-price"><PriceText :value="rb.book.price" /></span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- chips + 输入 -->
    <div class="ap-foot">
      <div class="chips">
        <button v-for="c in chips" :key="c" class="chip" :disabled="sending" @click="ask(c.replace(/^\S+\s/, ''))">
          {{ c }}
        </button>
      </div>
      <div class="input-row">
        <textarea
          v-model="input"
          class="ap-input"
          rows="1"
          placeholder="问问书童：我想读一本关于…"
          @keydown.enter.exact.prevent="ask(input)"
        ></textarea>
        <button class="send" :disabled="!canSend" @click="ask(input)">发送</button>
      </div>
      <p class="ap-tip">AI 生成内容仅供参考 · 借阅与库存以书店实际为准</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.ai-panel {
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, #fdfaf3, var(--c-paper));
  overflow: hidden;
}
.is-float {
  width: 380px;
  height: 580px;
  max-height: calc(100vh - 140px);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-pop);
}
.is-page {
  height: 100%;
  min-height: 560px;
  border-radius: var(--r-lg);
  box-shadow: var(--sh-card);
  border: 1px solid var(--c-line-soft);
}

.ap-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  color: #f6e9d0;
  background: linear-gradient(135deg, #8a3a29, var(--c-brand-deep));
  position: relative;
  &::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 3px;
    background: linear-gradient(90deg, var(--c-gold), transparent 70%);
  }
}
.ap-title {
  display: flex;
  align-items: center;
  gap: 10px;
}
.ap-avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(243, 217, 163, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 17px;
  animation: sg-spin 8s linear infinite;
}
.t {
  font-size: 16px;
  letter-spacing: 0.05em;
}
.s {
  font-size: 11px;
  opacity: 0.75;
  display: flex;
  align-items: center;
  gap: 5px;
  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #7fd6a0;
    box-shadow: 0 0 6px #7fd6a0;
    animation: sg-breathe 2s ease-in-out infinite;
  }
}
.ap-tools {
  display: flex;
  gap: 6px;
}
.tool {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  color: #f6e9d0;
  font-size: 14px;
  background: rgba(255, 255, 255, 0.1);
  transition: background 0.18s;
  &:hover {
    background: rgba(255, 255, 255, 0.22);
  }
}

.ap-body {
  flex: 1;
  overflow-y: auto;
  padding: 18px 16px 8px;
  scroll-behavior: smooth;
}
.msg-row {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  &.user {
    justify-content: flex-end;
  }
}
.msg-avatar {
  flex: none;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--c-gold), var(--c-gold-deep));
  color: #fff;
  font-size: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 2px;
}
.bubble {
  max-width: 78%;
  padding: 10px 14px;
  border-radius: 14px;
  font-size: 13.5px;
  line-height: 1.75;
  white-space: pre-wrap;
  word-break: break-word;
  animation: sg-fade-up 0.35s $ease-out-quint both;
}
.assistant .bubble {
  background: var(--c-card);
  border: 1px solid var(--c-line-soft);
  color: var(--c-ink);
  border-top-left-radius: 4px;
}
.user .bubble {
  background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
  color: #fff;
  border-top-right-radius: 4px;
}
.caret {
  color: var(--c-brand);
  animation: sg-blink 0.9s steps(1) infinite;
}
.thinking {
  color: var(--c-ink-3);
  .dots i {
    font-style: normal;
    animation: sg-blink 1.2s infinite;
    @for $i from 1 through 3 {
      &:nth-child(#{$i}) {
        animation-delay: #{$i * 0.2}s;
      }
    }
  }
}

.rec-list {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.rec-tip {
  font-size: 12px;
  color: var(--c-ink-3);
}
.rec-card {
  display: flex;
  gap: 10px;
  padding: 8px;
  border-radius: var(--r-sm);
  background: var(--c-paper);
  border: 1px solid var(--c-line-soft);
  cursor: pointer;
  transition: all 0.2s;
  &:hover {
    border-color: var(--c-gold);
    box-shadow: var(--sh-card);
    transform: translateX(3px);
  }
}
.rec-cover {
  width: 42px;
  flex: none;
}
.rec-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.rec-name {
  font-size: 13px;
  font-weight: 600;
}
.rec-author,
.rec-reason {
  font-size: 11px;
  color: var(--c-ink-3);
}
.rec-reason {
  color: var(--c-gold-deep);
}
.rec-price {
  font-size: 12px;
  font-weight: 600;
  color: var(--c-brand);
}

.ap-foot {
  flex: none;
  padding: 8px 16px 12px;
  background: var(--c-card);
  border-top: 1px solid var(--c-line-soft);
}
.chips {
  display: flex;
  gap: 6px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}
.chip {
  font-size: 11.5px;
  padding: 4px 11px;
  border-radius: var(--r-pill);
  border: 1px solid var(--c-line);
  color: var(--c-ink-2);
  background: var(--c-paper);
  transition: all 0.18s;
  &:hover:not(:disabled) {
    border-color: var(--c-brand);
    color: var(--c-brand);
    background: var(--c-brand-soft);
  }
  &:disabled {
    opacity: 0.5;
  }
}
.input-row {
  display: flex;
  gap: 8px;
  align-items: flex-end;
}
.ap-input {
  flex: 1;
  resize: none;
  max-height: 84px;
  min-height: 38px;
  padding: 9px 12px;
  border-radius: var(--r-md);
  border: 1.5px solid var(--c-line);
  background: var(--c-paper);
  font-size: 13px;
  outline: none;
  font-family: inherit;
  transition: border-color 0.18s;
  &:focus {
    border-color: var(--c-brand);
  }
}
.send {
  flex: none;
  height: 38px;
  padding: 0 20px;
  border-radius: var(--r-md);
  background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  transition: filter 0.18s, opacity 0.18s;
  &:hover:not(:disabled) {
    filter: brightness(1.08);
  }
  &:disabled {
    opacity: 0.45;
  }
}
.ap-tip {
  margin-top: 6px;
  font-size: 10.5px;
  color: var(--c-ink-3);
  text-align: center;
}
</style>
