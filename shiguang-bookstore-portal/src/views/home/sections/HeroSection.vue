<script setup lang="ts">
// Hero：左 62% 暖调纯 CSS 渐变轮播（5s 自动 + ken-burns 微推）+ 右 38% AI 荐书卡
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import type { BannerVO, BookVO, RecommendBlock } from '@/types'
import BookCover from '@/components/base/BookCover.vue'
import AiRecommendCard from '@/components/business/AiRecommendCard.vue'

const props = defineProps<{
  banners: BannerVO[]
  recommend: RecommendBlock
  decoBooks: BookVO[]
}>()
const emit = defineEmits<{ refresh: [] }>()
const router = useRouter()

const idx = ref(0)
let timer: number | null = null

const slides = computed(() => props.banners.length ? props.banners : [{ id: 'd', title: '时光书店', subtitle: '可借可买，与书慢慢相处' }])
const current = computed(() => slides.value[idx.value])

// 每页轮播配 2 本装饰书封（从在架书里取）
const decoPairs = computed<BookVO[][]>(() => {
  const list = props.decoBooks.length ? props.decoBooks : []
  return slides.value.map((_, i) => [list[i * 2] || list[0], list[i * 2 + 1] || list[1]] as BookVO[])
})

const palettes = [
  'linear-gradient(120deg, #7a3526 0%, #a24a33 48%, #c0794f 100%)',
  'linear-gradient(120deg, #6b3a24 0%, #94402e 50%, #b5763f 100%)',
  'linear-gradient(120deg, #5c3524 0%, #8a3f2c 52%, #bd8a52 100%)'
]

function goSlide(): void {
  const link = current.value?.linkUrl
  if (link) router.push(link)
}

function to(i: number): void {
  idx.value = i
  restart()
}

function next(): void {
  idx.value = (idx.value + 1) % slides.value.length
}

function restart(): void {
  if (timer !== null) window.clearInterval(timer)
  timer = window.setInterval(next, 5200)
}

onMounted(restart)
onBeforeUnmount(() => {
  if (timer !== null) window.clearInterval(timer)
})
</script>

<template>
  <section class="hero-section">
    <!-- 轮播 -->
    <div class="carousel">
      <transition-group name="kb">
        <div
          v-for="(b, i) in slides"
          v-show="i === idx"
          :key="b.id || i"
          class="slide"
          :style="{ background: palettes[i % palettes.length] }"
          @click="goSlide"
        >
          <div class="slide-bg-pattern"></div>
          <div class="slide-copy">
            <p class="kicker">SHIGUANG · SINCE 2017</p>
            <h1 class="font-serif">{{ b.title }}</h1>
            <p v-if="b.subtitle" class="subtitle">{{ b.subtitle }}</p>
            <button v-if="b.linkUrl" class="cta">进店看看 →</button>
          </div>
          <div class="slide-deco">
            <span class="d-book b1" v-if="decoPairs[i]?.[0]">
              <BookCover :src="decoPairs[i][0].cover" :title="decoPairs[i][0].title" />
            </span>
            <span class="d-book b2" v-if="decoPairs[i]?.[1]">
              <BookCover :src="decoPairs[i][1].cover" :title="decoPairs[i][1].title" />
            </span>
          </div>
        </div>
      </transition-group>

      <div class="dots">
        <button
          v-for="(b, i) in slides"
          :key="b.id || i"
          class="dot"
          :class="{ on: i === idx }"
          :aria-label="`第 ${i + 1} 张`"
          @click.stop="to(i)"
        ></button>
      </div>
      <div class="corner-mark font-serif">时光</div>
    </div>

    <!-- AI 卡 -->
    <div class="ai-slot">
      <AiRecommendCard
        :title="recommend.title"
        :basis="recommend.basis || '根据你最近的阅读口味'"
        :books="recommend.books"
        @refresh="emit('refresh')"
      />
    </div>
  </section>
</template>

<style scoped lang="scss">
.hero-section {
  display: grid;
  grid-template-columns: 62fr 38fr;
  gap: 18px;
  height: 420px;
}
.carousel {
  position: relative;
  border-radius: var(--r-lg);
  overflow: hidden;
  box-shadow: var(--sh-hover);
}
.slide {
  position: absolute;
  inset: 0;
  cursor: pointer;
  overflow: hidden;
}
.slide-bg-pattern {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(243, 230, 208, 0.07) 1px, transparent 1px);
  background-size: 26px 26px;
}
.slide-copy {
  position: relative;
  z-index: 2;
  padding: 52px 48px;
  color: #f6ead2;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.kicker {
  font-size: 11px;
  letter-spacing: 0.34em;
  color: rgba(243, 217, 163, 0.85);
  margin-bottom: 16px;
}
.slide-copy h1 {
  font-size: 42px;
  line-height: 1.35;
  letter-spacing: 0.05em;
  text-shadow: 0 3px 18px rgba(50, 20, 10, 0.35);
  max-width: 70%;
}
.subtitle {
  margin-top: 16px;
  font-size: 15px;
  line-height: 1.8;
  color: rgba(246, 234, 210, 0.85);
  max-width: 62%;
}
.cta {
  align-self: flex-start;
  margin-top: 28px;
  height: 40px;
  padding: 0 26px;
  border-radius: var(--r-pill);
  background: linear-gradient(135deg, #e0c189, var(--c-gold));
  color: #3a2620;
  font-size: 14px;
  font-weight: 700;
  box-shadow: 0 10px 24px rgba(30, 18, 12, 0.3);
  transition: transform 0.2s $ease-out-quint, filter 0.2s;
  &:hover {
    transform: translateY(-3px);
    filter: brightness(1.05);
  }
}
.slide-deco {
  position: absolute;
  right: 30px;
  bottom: -26px;
  z-index: 1;
  display: flex;
  align-items: flex-end;
}
.d-book {
  display: block;
  width: 150px;
  filter: drop-shadow(0 18px 26px rgba(35, 16, 8, 0.45));
  transition: transform 0.4s;
}
.d-book.b1 {
  transform: rotate(-7deg) translateY(18px);
}
.d-book.b2 {
  margin-left: -46px;
  transform: rotate(6deg);
  z-index: 2;
}
.slide:hover .d-book.b1 {
  transform: rotate(-9deg) translateY(10px);
}
.slide:hover .d-book.b2 {
  transform: rotate(8deg) translateY(-6px);
}
.dots {
  position: absolute;
  left: 48px;
  bottom: 26px;
  z-index: 5;
  display: flex;
  gap: 8px;
}
.dot {
  width: 22px;
  height: 4px;
  border-radius: 3px;
  background: rgba(246, 234, 210, 0.35);
  transition: all 0.3s $ease-out-quint;
  &.on {
    width: 38px;
    background: var(--c-gold);
  }
}
.corner-mark {
  position: absolute;
  right: -28px;
  top: -38px;
  z-index: 0;
  font-size: 190px;
  color: rgba(243, 230, 208, 0.06);
  line-height: 1;
  pointer-events: none;
  user-select: none;
}

/* ken-burns */
.kb-enter-active {
  animation: sg-ken-burns 6s ease-out both;
}
.kb-leave-active {
  transition: opacity 0.6s $ease-out-quint;
  opacity: 0;
}

.ai-slot {
  min-width: 0;
}

@media (max-width: $bp-pc) {
  .hero-section {
    grid-template-columns: 1fr;
    height: auto;
  }
  .carousel {
    height: 380px;
  }
  .ai-slot {
    min-height: 420px;
  }
}
@media (max-width: $bp-pad) {
  .carousel {
    height: 340px;
  }
  .slide-copy {
    padding: 36px 26px;
  }
  .slide-copy h1 {
    font-size: 30px;
    max-width: 100%;
  }
  .subtitle {
    max-width: 100%;
  }
  .slide-deco {
    display: none;
  }
  .dots {
    left: 26px;
  }
}
</style>
