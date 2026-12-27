<script setup lang="ts">
// 阅读画像：借阅/购买/消费数据 + 偏好分类分布 + AI 小结
import { onMounted, ref } from 'vue'
import { userApi } from '@/api/request/user'
import UserSideNav from '@/components/layout/UserSideNav.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import type { UserPortraitVO } from '@/types'

const portrait = ref<UserPortraitVO | null>(null)
const loading = ref(true)

onMounted(async () => {
  try {
    portrait.value = await userApi.getPortrait()
  } catch {
    portrait.value = null
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="user-page container">
    <UserSideNav />

    <main class="content">
      <header class="page-head">
        <h1 class="font-serif">阅读画像</h1>
        <p>根据你的借阅、购书与浏览，书斋为你勾勒的阅读侧影</p>
      </header>

      <div v-if="loading" class="tip">正在绘制你的画像…</div>

      <EmptyState
        v-else-if="!portrait || (!portrait.borrowCount && !portrait.purchaseCount)"
        title="画像还是一张白纸"
        desc="完善资料、多借几本书，书斋会慢慢懂你喜欢什么"
      >
        <template #action>
          <router-link class="go" to="/user/profile">去完善资料</router-link>
        </template>
      </EmptyState>

      <template v-else-if="portrait">
        <!-- 小结 -->
        <section class="summary-card">
          <span class="quote-mark">“</span>
          <p class="font-serif">{{ portrait.summary || '每一次翻阅，都在塑造独一无二的你。' }}</p>
        </section>

        <!-- 数据 -->
        <div class="stat-grid">
          <div class="stat">
            <strong class="num font-serif">{{ portrait.borrowCount }}</strong>
            <span>累计借阅</span>
          </div>
          <div class="stat">
            <strong class="num font-serif">{{ portrait.purchaseCount }}</strong>
            <span>累计购书</span>
          </div>
          <div class="stat">
            <strong class="num font-serif">¥{{ portrait.totalSpent?.toFixed(0) ?? '0' }}</strong>
            <span>书斋消费</span>
          </div>
        </div>

        <!-- 偏好分类 -->
        <section class="panel">
          <h3>偏好分类</h3>
          <div v-if="portrait.preferredCategories?.length" class="pref-list">
            <div v-for="c in portrait.preferredCategories.slice(0, 6)" :key="c.categoryId" class="pref">
              <span class="p-name">{{ c.categoryName }}</span>
              <div class="p-track"><span :style="{ width: `${Math.min(100, Math.round(c.weight * 100))}%` }"></span></div>
              <span class="p-val">{{ Math.round(c.weight * 100) }}%</span>
            </div>
          </div>
          <p v-else class="none">还没有足够的阅读行为来分析偏好</p>
        </section>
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
  background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
  color: #fff;
  font-size: 13.5px;
}
.summary-card {
  position: relative;
  background: linear-gradient(150deg, #3a2f27, #2b2520);
  border-radius: var(--r-lg);
  padding: 30px 34px 28px 52px;
  margin-bottom: 16px;
  box-shadow: var(--sh-card);
  overflow: hidden;
  &::after {
    content: '';
    position: absolute;
    right: -40px;
    top: -40px;
    width: 160px;
    height: 160px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(194, 160, 97, 0.28), transparent 70%);
  }
  .quote-mark {
    position: absolute;
    left: 22px;
    top: 6px;
    font-size: 52px;
    line-height: 1;
    color: var(--c-gold);
    opacity: 0.7;
    font-family: var(--font-serif);
  }
  p {
    position: relative;
    font-size: 17px;
    line-height: 1.9;
    color: #efe4cf;
  }
}
.stat-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  margin-bottom: 16px;
}
.stat {
  background: var(--c-card);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-card);
  padding: 24px 0;
  text-align: center;
  transition: transform 0.25s $ease-out-quint;
  &:hover {
    transform: translateY(-4px);
  }
  .num {
    display: block;
    font-size: 34px;
    color: var(--c-brand);
    line-height: 1.2;
  }
  span:not(.num) {
    font-size: 12.5px;
    color: var(--c-ink-3);
  }
}
.panel {
  background: var(--c-card);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-card);
  padding: 20px 22px;
  h3 {
    font-size: 15.5px;
    margin-bottom: 18px;
  }
}
.pref-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.pref {
  display: grid;
  grid-template-columns: 90px 1fr 44px;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  .p-name {
    color: var(--c-ink-2);
  }
  .p-track {
    height: 8px;
    border-radius: var(--r-pill);
    background: var(--c-paper-deep);
    overflow: hidden;
    span {
      display: block;
      height: 100%;
      border-radius: var(--r-pill);
      background: linear-gradient(90deg, var(--c-gold), var(--c-brand));
      transition: width 0.8s $ease-out-quint;
    }
  }
  .p-val {
    text-align: right;
    font-size: 12px;
    color: var(--c-gold-deep);
    font-variant-numeric: tabular-nums;
  }
}
.none {
  font-size: 13px;
  color: var(--c-ink-3);
  padding: 10px 0;
}
@media (max-width: $bp-pad) {
  .user-page {
    grid-template-columns: 1fr;
  }
  .stat-grid {
    grid-template-columns: 1fr;
  }
}
</style>
