<script setup lang="ts">
// 首页右栏：双榜 Tab（借阅/热销）+ 书店公告 + 每日书摘
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import type { NoticeVO, RankItemVO } from '@/types'
import RankList from '@/components/business/RankList.vue'

const props = defineProps<{
  borrowRank: RankItemVO[]
  saleRank: RankItemVO[]
  notices: NoticeVO[]
  quote?: { content: string; source: string }
}>()
const router = useRouter()
const tab = ref<'borrow' | 'sale'>('borrow')
const rank = () => (tab.value === 'borrow' ? props.borrowRank : props.saleRank)
</script>

<template>
  <aside class="right-col">
    <!-- 双榜 -->
    <div class="panel rank-panel v-reveal">
      <div class="rank-tabs">
        <button :class="{ on: tab === 'borrow' }" @click="tab = 'borrow'">借阅榜</button>
        <button :class="{ on: tab === 'sale' }" @click="tab = 'sale'">热销榜</button>
        <i class="tab-ink" :class="tab === 'borrow' ? 'green' : 'orange'">
          {{ tab === 'borrow' ? '📖' : '🛍' }}
        </i>
      </div>
      <transition name="fade" mode="out-in">
        <RankList :key="tab" :items="rank()" :unit="tab === 'borrow' ? '人在借' : '人购买'" />
      </transition>
      <button class="all-rank" @click="router.push('/search?sort=sales')">完整榜单 →</button>
    </div>

    <!-- 公告 -->
    <div class="panel notice-panel v-reveal">
      <h3 class="p-title font-serif">
        <span class="bell">📣</span>书店公告
      </h3>
      <ul class="notice-list">
        <li v-for="n in notices.slice(0, 5)" :key="n.id" @click="n.linkUrl ? router.push(n.linkUrl) : undefined">
          <span class="n-dot"></span>{{ n.title }}
        </li>
      </ul>
    </div>

    <!-- 每日书摘 -->
    <div class="panel quote-panel v-reveal" v-if="quote">
      <span class="q-mark font-serif">“</span>
      <p class="q-content font-serif">{{ quote.content }}</p>
      <p class="q-source">—— {{ quote.source }}</p>
    </div>
  </aside>
</template>

<style scoped lang="scss">
.right-col {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.panel {
  background: var(--c-card);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-card);
  padding: 18px 18px 16px;
}
.rank-panel {
  position: relative;
}
.rank-tabs {
  display: flex;
  gap: 20px;
  margin-bottom: 12px;
  border-bottom: 1px solid var(--c-line-soft);
  position: relative;
  button {
    position: relative;
    padding-bottom: 10px;
    font-size: 16px;
    font-family: var(--font-serif);
    color: var(--c-ink-3);
    transition: color 0.2s;
    &.on {
      color: var(--c-brand);
      font-weight: 600;
      &::after {
        content: '';
        position: absolute;
        left: 0;
        right: 0;
        bottom: -1px;
        height: 2.5px;
        border-radius: 2px;
        background: linear-gradient(90deg, var(--c-brand), var(--c-gold));
      }
    }
  }
  .tab-ink {
    margin-left: auto;
    font-style: normal;
    font-size: 16px;
    padding-bottom: 8px;
  }
}
.all-rank {
  width: 100%;
  margin-top: 8px;
  padding-top: 10px;
  border-top: 1px dashed var(--c-line-soft);
  font-size: 12.5px;
  color: var(--c-ink-3);
  transition: color 0.18s;
  &:hover {
    color: var(--c-brand);
  }
}
.p-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 17px;
  margin-bottom: 12px;
}
.bell {
  font-size: 15px;
}
.notice-list {
  display: flex;
  flex-direction: column;
}
.notice-list li {
  position: relative;
  padding: 8px 0 8px 18px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--c-ink-2);
  cursor: default;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  .n-dot {
    position: absolute;
    left: 2px;
    top: 15px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--c-gold);
  }
  &:hover {
    color: var(--c-brand);
    .n-dot {
      background: var(--c-brand);
    }
  }
}
.quote-panel {
  position: relative;
  background: linear-gradient(160deg, #3a2f27, #2b2520);
  color: #ece0ca;
  overflow: hidden;
  &::after {
    content: '书';
    position: absolute;
    right: -8px;
    bottom: -26px;
    font-family: var(--font-serif);
    font-size: 110px;
    color: rgba(255, 255, 255, 0.04);
    line-height: 1;
  }
}
.q-mark {
  font-size: 34px;
  color: var(--c-gold);
  line-height: 1;
}
.q-content {
  margin-top: 8px;
  font-size: 15.5px;
  line-height: 1.9;
}
.q-source {
  margin-top: 12px;
  font-size: 12px;
  color: #b0a083;
  text-align: right;
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s $ease-out-quint;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
