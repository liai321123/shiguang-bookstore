<script setup lang="ts">
// 读者门户主框架：吸顶 Header + 路由内容（淡入）+ 富页脚 + AI 浮钮 + 回顶
import AppHeader from '@/components/layout/AppHeader.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import AiFloatButton from '@/components/layout/AiFloatButton.vue'
import BackTop from '@/components/layout/BackTop.vue'
</script>

<template>
  <div class="portal-layout">
    <AppHeader />
    <main class="portal-main">
      <router-view v-slot="{ Component }">
        <transition name="page" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
    <AppFooter />
    <AiFloatButton />
    <BackTop />
  </div>
</template>

<style scoped lang="scss">
.portal-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}
.portal-main {
  flex: 1;
}
.page-enter-active {
  transition: opacity 0.3s $ease-out-quint, transform 0.3s $ease-out-quint;
}
.page-enter-from {
  opacity: 0;
  transform: translateY(14px);
}
</style>
