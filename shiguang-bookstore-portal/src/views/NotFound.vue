<script setup lang="ts">
// 404 页：墨色书页风，「这一页被借走了」+ 回首页
import { useRouter } from 'vue-router'

const router = useRouter()

function goHome(): void {
  router.replace('/')
}
function goBack(): void {
  router.back()
}
</script>

<template>
  <div class="nf-page">
    <!-- 漂浮书页装饰 -->
    <span class="float-page p1"></span>
    <span class="float-page p2"></span>
    <span class="float-page p3"></span>

    <div class="nf-card">
      <p class="nf-code font-serif">404</p>
      <div class="nf-divider"><i></i><span>✦</span><i></i></div>
      <h1 class="nf-title font-serif">这一页被借走了</h1>
      <p class="nf-desc">
        你要找的页面或许正躺在某位读者的书桌上。<br>
        不妨回到书架前，重新挑一本好书。
      </p>
      <div class="nf-actions">
        <button class="btn-primary" @click="goHome">回到首页</button>
        <button class="btn-ghost" @click="goBack">返回上一页</button>
      </div>
      <p class="nf-foot">时光书店 · 每一页都值得被认真阅读</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.nf-page {
  position: relative;
  min-height: calc(100vh - 200px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px 20px;
  overflow: hidden;
  background:
    radial-gradient(ellipse 60% 50% at 50% 30%, rgba(194, 160, 97, 0.12), transparent 70%),
    linear-gradient(180deg, var(--c-paper), #f1e9da);
}

.nf-card {
  position: relative;
  z-index: 1;
  text-align: center;
  animation: sg-fade-up 0.7s $ease-out-quint both;
}

.nf-code {
  font-size: 120px;
  line-height: 1;
  letter-spacing: 0.06em;
  background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep) 55%, var(--c-gold));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  text-shadow: 0 12px 40px rgba(140, 55, 38, 0.18);
}

.nf-divider {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin: 18px 0 20px;
  color: var(--c-gold);
  i {
    width: 56px;
    height: 1px;
    background: linear-gradient(90deg, transparent, var(--c-gold));
    &:last-child {
      background: linear-gradient(90deg, var(--c-gold), transparent);
    }
  }
  span {
    font-size: 13px;
  }
}

.nf-title {
  font-size: 26px;
  color: var(--c-ink);
  letter-spacing: 0.08em;
}

.nf-desc {
  margin-top: 14px;
  font-size: 14px;
  line-height: 2;
  color: var(--c-ink-3);
}

.nf-actions {
  margin-top: 30px;
  display: flex;
  justify-content: center;
  gap: 14px;
  flex-wrap: wrap;
}
.btn-primary {
  padding: 12px 34px;
  border-radius: 999px;
  font-size: 14px;
  letter-spacing: 0.1em;
  color: #fff;
  background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
  box-shadow: 0 10px 24px rgba(140, 55, 38, 0.28);
  transition: transform 0.25s $ease-out-quint, box-shadow 0.25s;
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 14px 32px rgba(140, 55, 38, 0.36);
  }
}
.btn-ghost {
  padding: 12px 30px;
  border-radius: 999px;
  font-size: 14px;
  letter-spacing: 0.1em;
  color: var(--c-ink-2);
  border: 1px solid var(--c-line);
  background: var(--c-card);
  transition: border-color 0.2s, color 0.2s, transform 0.25s $ease-out-quint;
  &:hover {
    color: var(--c-brand);
    border-color: var(--c-brand);
    transform: translateY(-2px);
  }
}

.nf-foot {
  margin-top: 44px;
  font-size: 12px;
  letter-spacing: 0.2em;
  color: var(--c-ink-3);
  opacity: 0.8;
}

// 漂浮书页
.float-page {
  position: absolute;
  border-radius: 3px;
  background: linear-gradient(135deg, #fffdf6, #f3e9d2);
  border: 1px solid rgba(194, 160, 97, 0.35);
  box-shadow: 0 14px 30px rgba(43, 37, 32, 0.1);
  animation: sg-float-y 7s ease-in-out infinite;
  &::after {
    content: '';
    position: absolute;
    inset: 8px;
    background: repeating-linear-gradient(
      180deg,
      transparent 0 7px,
      rgba(43, 37, 32, 0.08) 7px 8px
    );
  }
}
.p1 {
  width: 90px;
  height: 120px;
  left: 12%;
  top: 18%;
  transform: rotate(-10deg);
}
.p2 {
  width: 70px;
  height: 96px;
  right: 14%;
  top: 24%;
  transform: rotate(8deg);
  animation-delay: 1.6s;
}
.p3 {
  width: 60px;
  height: 82px;
  right: 26%;
  bottom: 16%;
  transform: rotate(-6deg);
  animation-delay: 3s;
}
</style>
