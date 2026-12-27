<script setup lang="ts">
// 首页 Hero 右侧 AI 荐书卡：打字机问候 + 推荐理由 + 书封层叠 + 一键问书童
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useTyped } from '@/composables/useTyped'
import type { BookVO } from '@/types'
import BookCover from '@/components/base/BookCover.vue'
import RatingStars from '@/components/base/RatingStars.vue'

const props = defineProps<{ title: string; basis: string; books: BookVO[] }>()
const emit = defineEmits<{ refresh: [] }>()
const router = useRouter()

const GREETINGS = [
  '今天，想为自己挑一本怎样的书？',
  '读不进去的时候，也许该换一本对味的。',
  '好书不必多，一本值得反复读就够了。',
  '把选书这件小事，交给懂你的书童。'
]
const greetIdx = ref(0)
const typed = useTyped(30)
const rotating = ref(false)
let timer: number | null = null

onMounted(() => {
  void typed.type(GREETINGS[0])
  timer = window.setInterval(() => {
    if (!rotating.value) {
      greetIdx.value = (greetIdx.value + 1) % GREETINGS.length
      rotating.value = true
      void typed.type(GREETINGS[greetIdx.value]).then(() => {
        rotating.value = false
      })
    }
  }, 5200)
})
onBeforeUnmount(() => {
  if (timer !== null) window.clearInterval(timer)
})

const top3 = computed(() => props.books.slice(0, 3))

function askAi(): void {
  router.push('/ai/chat')
}

function seeMore(): void {
  router.push('/ai/chat')
}
</script>

<template>
  <div class="ai-card v-reveal">
    <div class="card-head">
      <span class="spark">✦</span>
      <div>
        <p class="h-title font-serif">AI 书童荐书</p>
        <p class="h-basis">{{ basis }}</p>
      </div>
    </div>

    <p class="greet">
      {{ typed.output.value }}<span v-if="typed.typing.value" class="caret">▌</span>
    </p>

    <div class="book-stack">
      <button
        v-for="(b, i) in top3"
        :key="b.id"
        class="stack-item"
        :style="{ zIndex: 10 - i }"
        @click="router.push(`/book/${b.id}`)"
      >
        <span class="s-cover" :style="{ marginLeft: i === 0 ? '0' : '-46px', transform: `rotate(${(i - 1) * -4}deg)` }">
          <BookCover :src="b.cover" :title="b.title" />
        </span>
        <span class="s-meta" :class="{ first: i === 0 }">
          <span class="s-name ellipsis-2">{{ b.title }}</span>
          <span class="s-author">{{ b.author }}</span>
          <RatingStars :value="b.avgRating" :show-score="false" />
        </span>
      </button>
    </div>

    <div class="card-actions">
      <button class="ghost" @click="emit('refresh')">
        <span class="refresh-ico">⟳</span> 换一批
      </button>
      <button class="primary" @click="askAi">
        ✦ 问问书童
      </button>
    </div>
    <p class="card-foot" @click="seeMore">基于你的阅读口味 · 查看完整推荐 →</p>
  </div>
</template>

<style scoped lang="scss">
.ai-card {
  position: relative;
  height: 100%;
  border-radius: var(--r-lg);
  padding: 24px 22px 20px;
  background:
    linear-gradient(160deg, rgba(62, 45, 30, 0.92), rgba(43, 37, 32, 0.94)),
    radial-gradient(circle at 85% 0%, rgba(194, 160, 97, 0.4), transparent 55%);
  color: #f1e6d2;
  box-shadow: 0 18px 44px rgba(38, 26, 16, 0.35);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image: radial-gradient(rgba(243, 230, 208, 0.05) 1px, transparent 1px),
      radial-gradient(rgba(243, 230, 208, 0.04) 1px, transparent 1px);
    background-size: 22px 22px;
    pointer-events: none;
  }
}
.card-head {
  display: flex;
  align-items: center;
  gap: 10px;
  position: relative;
}
.spark {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--c-gold), #a9834a);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  color: #2b2520;
  box-shadow: 0 4px 14px rgba(194, 160, 97, 0.45);
  animation: sg-breathe 3.2s ease-in-out infinite;
}
.h-title {
  font-size: 17px;
  letter-spacing: 0.05em;
}
.h-basis {
  font-size: 11px;
  color: #c9b68e;
  margin-top: 2px;
}
.greet {
  margin: 16px 0 18px;
  font-family: var(--font-serif);
  font-size: 17px;
  line-height: 1.7;
  min-height: 58px;
  color: #f5ead8;
}
.caret {
  color: var(--c-gold);
  animation: sg-blink 0.9s steps(1) infinite;
}
.book-stack {
  flex: 1;
  display: flex;
  align-items: stretch;
  padding: 8px 0 4px;
}
.stack-item {
  display: flex;
  align-items: center;
  min-width: 0;
  text-align: left;
  cursor: pointer;
  .s-cover {
    width: 74px;
    flex: none;
    transition: transform 0.3s $ease-out-quint;
  }
  .s-meta {
    display: none;
  }
  &:first-child {
    flex: 1;
    min-width: 0;
    gap: 12px;
  }
  &.first .s-meta {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    overflow: hidden;
  }
  &:hover {
    .s-cover {
      transform: translateY(-6px) rotate(0deg) !important;
    }
  }
}
.s-name {
  font-family: var(--font-serif);
  font-size: 16px;
  color: #f5ead8;
}
.s-author {
  font-size: 12px;
  color: #c9b68e;
}
.card-actions {
  display: flex;
  gap: 10px;
  margin-top: 16px;
}
.ghost,
.primary {
  flex: 1;
  height: 38px;
  border-radius: var(--r-pill);
  font-size: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all 0.2s;
}
.ghost {
  border: 1px solid rgba(243, 230, 208, 0.35);
  color: #e7d3a4;
  background: rgba(255, 255, 255, 0.05);
  &:hover {
    background: rgba(255, 255, 255, 0.12);
  }
  .refresh-ico {
    display: inline-block;
    transition: transform 0.5s $ease-out-quint;
  }
  &:hover .refresh-ico {
    transform: rotate(180deg);
  }
}
.primary {
  flex: 1.2;
  background: linear-gradient(135deg, #d8b477, var(--c-gold));
  color: #2b2520;
  font-weight: 700;
  box-shadow: 0 8px 22px rgba(194, 160, 97, 0.3);
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 12px 28px rgba(194, 160, 97, 0.42);
  }
}
.card-foot {
  margin-top: 12px;
  font-size: 11px;
  color: #a9966f;
  text-align: center;
  cursor: pointer;
  transition: color 0.2s;
  &:hover {
    color: var(--c-gold);
  }
}
</style>
