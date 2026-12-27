<script setup lang="ts">
// 全局 AI 书童浮钮：呼吸光晕，展开 380×580 对话面板
import { ref } from 'vue'
import AiChatPanel from '@/components/business/AiChatPanel.vue'

const open = ref(false)
</script>

<template>
  <div class="ai-float">
    <transition name="panel">
      <div v-if="open" class="panel-wrap">
        <AiChatPanel mode="float" @close="open = false" />
      </div>
    </transition>

    <transition name="pop">
      <button
        v-if="!open"
        class="fab"
        aria-label="AI 书童"
        @click="open = true"
      >
        <span class="halo"></span>
        <span class="ico">✦</span>
        <span class="txt">AI 书童</span>
      </button>
    </transition>
    <button v-if="open" class="fab is-open" aria-label="收起 AI 书童" @click="open = false">
      <span class="ico">✕</span>
    </button>
  </div>
</template>

<style scoped lang="scss">
.ai-float {
  position: fixed;
  right: 28px;
  bottom: 28px;
  z-index: var(--z-sticky);
}
.panel-wrap {
  position: absolute;
  right: 0;
  bottom: 64px;
  width: 380px;
}
.fab {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 52px;
  padding: 0 22px;
  border-radius: var(--r-pill);
  background: linear-gradient(135deg, #c2513a, var(--c-brand-deep));
  color: #fbeede;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.05em;
  box-shadow: 0 12px 30px rgba(140, 55, 38, 0.42);
  transition: transform 0.25s $ease-spring, filter 0.2s;
  &:hover {
    transform: translateY(-3px);
    filter: brightness(1.06);
  }
  .ico {
    font-size: 18px;
    line-height: 1;
  }
  .halo {
    position: absolute;
    inset: -6px;
    border-radius: 50%;
    border: 2px solid rgba(176, 74, 54, 0.35);
    animation: sg-breathe 2.6s ease-in-out infinite;
    pointer-events: none;
  }
  &.is-open {
    width: 52px;
    padding: 0;
    justify-content: center;
    border-radius: 50%;
    .ico {
      margin: 0;
    }
  }
}
.panel-enter-active,
.panel-leave-active {
  transition: opacity 0.28s $ease-out-quint, transform 0.28s $ease-out-quint;
  transform-origin: bottom right;
}
.panel-enter-from,
.panel-leave-to {
  opacity: 0;
  transform: translateY(18px) scale(0.9);
}
.pop-enter-active {
  animation: sg-pop-in 0.4s $ease-spring both;
}
.pop-leave-active {
  transition: opacity 0.2s, transform 0.2s;
}
.pop-leave-to {
  transform: scale(0.85);
  opacity: 0;
}
@media (max-width: $bp-pad) {
  .ai-float {
    right: 16px;
    bottom: 16px;
  }
  .panel-wrap {
    position: fixed;
    right: 12px;
    left: 12px;
    width: auto;
    bottom: 84px;
  }
  .panel-wrap :deep(.ai-panel) {
    width: 100%;
    height: 62vh;
  }
}
</style>
