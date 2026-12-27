<script setup lang="ts">
// 空白布局：登录/注册等全屏沉浸页
</script>

<template>
  <div class="blank-layout">
    <router-view />
  </div>
</template>

<style scoped lang="scss">
.blank-layout {
  min-height: 100vh;
  background: var(--c-paper);
}
</style>
