<script setup lang="ts">
// 书卡骨架（A18 shimmer）
</script>

<template>
  <div class="skeleton-card">
    <div class="sk-cover"></div>
    <div class="sk-line w80"></div>
    <div class="sk-line w55"></div>
    <div class="sk-bottom">
      <div class="sk-line w40"></div>
      <div class="sk-line w28"></div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.skeleton-card {
  background: var(--c-card);
  border-radius: var(--r-md);
  padding: 12px;
  box-shadow: var(--sh-card);
}
.sk-cover {
  width: 100%;
  aspect-ratio: 3 / 4;
  border-radius: 6px;
  margin-bottom: 12px;
}
.sk-line {
  height: 12px;
  border-radius: 6px;
  margin-bottom: 8px;
}
.sk-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 10px;
}
.w80 {
  width: 80%;
}
.w55 {
  width: 55%;
}
.w40 {
  width: 40%;
  height: 16px;
}
.w28 {
  width: 28%;
  height: 16px;
}
.sk-cover,
.sk-line {
  background: linear-gradient(90deg, #efe7d7 25%, #f7f1e4 37%, #efe7d7 63%);
  background-size: 400px 100%;
  animation: sg-shimmer 1.4s infinite linear;
}
</style>
