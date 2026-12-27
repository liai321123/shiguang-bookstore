<script setup lang="ts">
// 个人中心侧边导航：读者卡 + 功能菜单
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()

const items = [
  { to: '/user/profile', icon: '👤', label: '个人资料' },
  { to: '/user/portrait', icon: '🧭', label: '阅读画像' },
  { to: '/user/borrows', icon: '📖', label: '我的借阅' },
  { to: '/orders', icon: '🧾', label: '我的订单' },
  { to: '/user/booklists', icon: '📜', label: '我的书单' },
  { to: '/user/messages', icon: '🔔', label: '消息中心' }
]
</script>

<template>
  <aside class="side-nav v-reveal">
    <div class="reader-card">
      <span class="avatar">
        {{ (userStore.profile?.nickname || '读').slice(0, 1) }}
      </span>
      <p class="nick">{{ userStore.profile?.nickname || '读者' }}</p>
      <p class="uname">@{{ userStore.profile?.username }}</p>
      <router-link to="/user/portrait" class="portrait-entry">查看我的阅读画像 →</router-link>
    </div>
    <nav class="menu">
      <router-link
        v-for="it in items"
        :key="it.to"
        :to="it.to"
        class="m-item"
        active-class="on"
      >
        <span class="m-ico">{{ it.icon }}</span>
        {{ it.label }}
        <span class="m-arrow">›</span>
      </router-link>
    </nav>
  </aside>
</template>

<style scoped lang="scss">
.side-nav {
  width: 220px;
  flex: none;
  align-self: flex-start;
  position: sticky;
  top: 124px;
}
.reader-card {
  background: linear-gradient(160deg, #3a2f27, #2b2520);
  border-radius: var(--r-lg);
  padding: 24px 18px 20px;
  text-align: center;
  color: #efe4cf;
  box-shadow: var(--sh-card);
}
.avatar {
  width: 62px;
  height: 62px;
  margin: 0 auto 12px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--c-gold), var(--c-gold-deep));
  color: #fff;
  font-size: 26px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 20px rgba(194, 160, 97, 0.35);
}
.nick {
  font-family: var(--font-serif);
  font-size: 18px;
}
.uname {
  font-size: 12px;
  color: #a89876;
  margin-top: 2px;
}
.portrait-entry {
  display: inline-block;
  margin-top: 14px;
  font-size: 12px;
  color: var(--c-gold);
  padding: 5px 14px;
  border: 1px solid rgba(194, 160, 97, 0.4);
  border-radius: var(--r-pill);
  transition: background 0.2s;
  &:hover {
    background: rgba(194, 160, 97, 0.15);
  }
}
.menu {
  margin-top: 14px;
  background: var(--c-card);
  border-radius: var(--r-lg);
  padding: 8px;
  box-shadow: var(--sh-card);
}
.m-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: var(--r-sm);
  font-size: 14px;
  color: var(--c-ink-2);
  transition: all 0.18s;
  .m-arrow {
    margin-left: auto;
    opacity: 0;
    transform: translateX(-4px);
    transition: all 0.2s;
    color: var(--c-brand);
  }
  &:hover {
    background: var(--c-paper-deep);
  }
  &.on {
    background: var(--c-brand-soft);
    color: var(--c-brand);
    font-weight: 600;
    .m-arrow {
      opacity: 1;
      transform: none;
    }
  }
  .m-ico {
    font-size: 16px;
  }
}
@media (max-width: $bp-pad) {
  .side-nav {
    position: static;
    width: 100%;
  }
  .menu {
    display: flex;
    overflow-x: auto;
    gap: 4px;
  }
  .m-item {
    flex: none;
    .m-arrow {
      display: none;
    }
  }
}
</style>
