<script setup lang="ts">
// 衬线楼层标题：中文大标 + 英文小标 + 右侧更多链接/换一批插槽
withDefaults(
  defineProps<{
    title: string
    enTitle?: string
    moreLink?: string
    moreText?: string
    accent?: 'brand' | 'gold'
  }>(),
  { enTitle: '', moreLink: '', moreText: '更多', accent: 'brand' }
)
</script>

<template>
  <div class="section-header">
    <div class="titles">
      <span class="bar" :class="`is-${accent}`"></span>
      <h2 class="font-serif t-title">{{ title }}</h2>
      <span v-if="enTitle" class="t-en">{{ enTitle }}</span>
    </div>
    <div class="extra">
      <slot name="extra" />
      <router-link v-if="moreLink" :to="moreLink" class="more">
        {{ moreText }}
        <span class="arrow">→</span>
      </router-link>
    </div>
  </div>
</template>

<style scoped lang="scss">
.section-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 18px;
}
.titles {
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.bar {
  width: 5px;
  height: 22px;
  border-radius: 3px;
  align-self: center;
  background: linear-gradient(180deg, var(--c-brand), var(--c-brand-deep));
  &.is-gold {
    background: linear-gradient(180deg, var(--c-gold), var(--c-gold-deep));
  }
}
.t-title {
  font-size: 24px;
  color: var(--c-ink);
  letter-spacing: 0.02em;
}
.t-en {
  font-size: 11px;
  letter-spacing: 0.22em;
  color: var(--c-gold-deep);
  text-transform: uppercase;
  padding-bottom: 3px;
}
.more {
  font-size: 13px;
  color: var(--c-ink-3);
  display: inline-flex;
  align-items: center;
  gap: 2px;
  .arrow {
    transition: transform 0.2s $ease-out-quint;
  }
  &:hover {
    color: var(--c-brand);
    .arrow {
      transform: translateX(4px);
    }
  }
}
@media (max-width: $bp-pad) {
  .t-title {
    font-size: 20px;
  }
  .t-en {
    display: none;
  }
}
</style>
