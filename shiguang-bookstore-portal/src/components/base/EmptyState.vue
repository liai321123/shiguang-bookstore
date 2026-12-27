<script setup lang="ts">
// 空态：CSS 书脊插画 + 文案 + 动作插槽
withDefaults(defineProps<{ title?: string; desc?: string }>(), {
  title: '这里还空空的',
  desc: ''
})
</script>

<template>
  <div class="empty-state">
    <div class="shelf-illus" aria-hidden="true">
      <span class="book b1"></span>
      <span class="book b2"></span>
      <span class="book b3"></span>
      <span class="board"></span>
    </div>
    <p class="t-title font-serif">{{ title }}</p>
    <p v-if="desc" class="t-desc">{{ desc }}</p>
    <div v-if="$slots.action" class="action"><slot name="action" /></div>
  </div>
</template>

<style scoped lang="scss">
.empty-state {
  padding: 56px 20px;
  text-align: center;
  animation: sg-fade-up 0.5s $ease-out-quint both;
}
.shelf-illus {
  position: relative;
  width: 132px;
  height: 84px;
  margin: 0 auto 18px;
  .book {
    position: absolute;
    bottom: 10px;
    width: 16px;
    border-radius: 2px 3px 0 0;
    opacity: 0.55;
  }
  .b1 {
    left: 34px;
    height: 46px;
    background: linear-gradient(180deg, var(--c-brand), var(--c-brand-deep));
    transform: rotate(-6deg);
  }
  .b2 {
    left: 58px;
    height: 58px;
    background: linear-gradient(180deg, var(--c-gold), var(--c-gold-deep));
  }
  .b3 {
    left: 82px;
    height: 38px;
    background: linear-gradient(180deg, var(--c-borrow), #2f6f4f);
    transform: rotate(5deg);
  }
  .board {
    position: absolute;
    bottom: 4px;
    left: 14px;
    right: 14px;
    height: 6px;
    border-radius: 3px;
    background: var(--c-paper-deep);
  }
}
.t-title {
  font-size: 18px;
  color: var(--c-ink-2);
}
.t-desc {
  margin-top: 6px;
  font-size: 13px;
  color: var(--c-ink-3);
}
.action {
  margin-top: 18px;
}
</style>
