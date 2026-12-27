<script setup lang="ts">
// 快捷入口：5 枚图标卡（A1 弹入）
const items = [
  { icon: '🗂', label: '分类找书', to: '/category', desc: '10 大书房' },
  { icon: '🔥', label: '本周热榜', to: '/search?sort=sales', desc: '大家都在读' },
  { icon: '🆕', label: '新书上架', to: '/search?sort=new', desc: '新鲜刚拆封' },
  { icon: '✦', label: 'AI 荐书', to: '/ai/chat', desc: '问问书童' },
  { icon: '📜', label: '书单广场', to: '/#booklists', desc: '读者都在读' }
]
</script>

<template>
  <section class="quick-nav">
    <router-link
      v-for="(it, i) in items"
      :key="it.label"
      :to="it.to"
      class="qn-card v-reveal"
      :style="{ transitionDelay: i * 70 + 'ms' }"
    >
      <span class="qn-ico">{{ it.icon }}</span>
      <span class="qn-meta">
        <strong>{{ it.label }}</strong>
        <em>{{ it.desc }}</em>
      </span>
      <span class="qn-arrow">→</span>
    </router-link>
  </section>
</template>

<style scoped lang="scss">
.quick-nav {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 14px;
}
.qn-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 18px;
  background: var(--c-card);
  border-radius: var(--r-md);
  box-shadow: var(--sh-card);
  border: 1px solid transparent;
  transition: transform 0.3s $ease-out-quint, box-shadow 0.3s, border-color 0.3s;
  &:hover {
    transform: translateY(-5px);
    box-shadow: var(--sh-hover);
    border-color: var(--c-gold-soft);
    .qn-arrow {
      opacity: 1;
      transform: none;
      color: var(--c-brand);
    }
    .qn-ico {
      transform: scale(1.1) rotate(-4deg);
    }
  }
}
.qn-ico {
  width: 46px;
  height: 46px;
  flex: none;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 23px;
  background: linear-gradient(135deg, var(--c-gold-soft), #f1e4c8);
  transition: transform 0.3s $ease-spring;
}
.qn-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  strong {
    font-size: 14.5px;
    color: var(--c-ink);
  }
  em {
    font-style: normal;
    font-size: 11.5px;
    color: var(--c-ink-3);
    white-space: nowrap;
  }
}
.qn-arrow {
  margin-left: auto;
  color: var(--c-ink-3);
  opacity: 0;
  transform: translateX(-6px);
  transition: all 0.25s $ease-out-quint;
}
@media (max-width: $bp-pc) {
  .quick-nav {
    grid-template-columns: repeat(3, 1fr);
  }
}
@media (max-width: $bp-pad) {
  .quick-nav {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
