<script setup lang="ts">
// 吸顶两层式 Header：公告条 + Logo/搜索/操作区 + 导航条/分类巨幕
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useWindowScroll, useEventListener } from '@vueuse/core'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { useCartStore } from '@/stores/cart'
import { useHomeStore } from '@/stores/home'
import { bookApi } from '@/api/request/book'
import { borrowApi } from '@/api/request/borrow'
import { notificationApi } from '@/api/request/notification'
import type { CategoryVO } from '@/types'
import SearchBar from '@/components/business/SearchBar.vue'
import CategoryMegaMenu from '@/components/business/CategoryMegaMenu.vue'
import MarqueeNotice from '@/components/base/MarqueeNotice.vue'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const cartStore = useCartStore()
const homeStore = useHomeStore()

const { y } = useWindowScroll()
const shrunk = computed(() => y.value > 40)

const categories = ref<CategoryVO[]>([])
const megaVisible = ref(false)
const unread = ref(0)
const borrowingCount = ref(0)
const mobileNavOpen = ref(false)
const mobileSearchOpen = ref(false)
const userMenuOpen = ref(false)

const notices = computed(() => homeStore.data?.notices ?? [])

const navs = [
  { label: '首页', to: '/' },
  { label: '本周热门', to: '/search?sort=sales' },
  { label: '新书上架', to: '/search?sort=new' },
  { label: '智能书集', to: '/#booksets' },
  { label: 'AI 荐书', to: '/ai/chat' }
]

let pollTimer: number | null = null

async function refreshBadges(): Promise<void> {
  if (!userStore.isLoggedIn) {
    unread.value = 0
    borrowingCount.value = 0
    return
  }
  try {
    const [n, bs] = await Promise.all([
      notificationApi.getUnreadCount(),
      borrowApi.getBorrows('BORROWING')
    ])
    unread.value = n.count
    borrowingCount.value = bs.length
  } catch {
    /* ignore */
  }
}

onMounted(async () => {
  categories.value = await bookApi.getCategories()
  homeStore.load().catch(() => undefined)
  if (userStore.isLoggedIn) {
    cartStore.fetchCart().catch(() => undefined)
    refreshBadges()
    pollTimer = window.setInterval(refreshBadges, 60000)
  }
  useEventListener(document, 'sg:auth-changed', refreshBadges)
})

onBeforeUnmount(() => {
  if (pollTimer !== null) window.clearInterval(pollTimer)
})

function authGuard(to: string): void {
  if (userStore.isLoggedIn) {
    router.push(to)
    return
  }
  ElMessage.warning('请先登录')
  router.push({ path: '/auth/login', query: { redirect: encodeURIComponent(to) } })
}

async function onLogout(): Promise<void> {
  await userStore.logout()
  cartStore.clear()
  unread.value = 0
  borrowingCount.value = 0
  userMenuOpen.value = false
  ElMessage.success('已退出登录')
  router.push('/')
}

function closeMega(e: MouseEvent): void {
  if (!(e.target as HTMLElement).closest('.mega-trigger')) megaVisible.value = false
}
onMounted(() => document.addEventListener('click', closeMega))
onBeforeUnmount(() => document.removeEventListener('click', closeMega))
</script>

<template>
  <header class="app-header" :class="{ shrunk }">
    <!-- 公告条 -->
    <div class="notice-bar">
      <div class="container bar-inner">
        <MarqueeNotice :notices="notices" />
        <div class="bar-links hide-mobile">
          <router-link to="/user/borrows" class="bl">借阅规则</router-link>
          <span class="sep">|</span>
          <span class="bl">客服 400-820-1024（9:00–21:00）</span>
        </div>
      </div>
    </div>

    <!-- 第一行 -->
    <div class="row1">
      <div class="container r1-inner">
        <router-link to="/" class="logo">
          <span class="seal">书</span>
          <span class="logo-text">
            <strong class="font-serif">时光书店</strong>
            <em>SHIGUANG BOOKSTORE</em>
          </span>
        </router-link>

        <div class="search-slot hide-mobile">
          <SearchBar size="md" />
        </div>

        <div class="actions">
          <button class="act ai-btn hide-mobile" @click="router.push('/ai/chat')">
            <span class="ai-ico">✦</span>AI 书童
          </button>

          <button class="icon-act hide-mobile" title="消息中心" @click="authGuard('/user/messages')">
            🔔
            <span v-if="unread" class="bubble">{{ unread > 99 ? '99+' : unread }}</span>
          </button>

          <button class="icon-act hide-mobile" title="我的借阅" @click="authGuard('/user/borrows')">
            📖
            <span v-if="borrowingCount" class="bubble green">{{ borrowingCount }}</span>
          </button>

          <button id="sg-cart-target" class="icon-act" title="购物车" @click="authGuard('/cart')">
            🛒
            <span v-if="cartStore.count" class="bubble orange">{{ cartStore.count }}</span>
          </button>

          <!-- 头像下拉 / 登录注册 -->
          <div v-if="userStore.isLoggedIn" class="user-menu">
            <button class="user-btn" @click.stop="userMenuOpen = !userMenuOpen">
              <span class="avatar">
                {{ (userStore.profile?.nickname || userStore.profile?.username || '读').slice(0, 1) }}
              </span>
              <span class="uname hide-mobile">{{ userStore.profile?.nickname || '读者' }}</span>
              <span class="caret hide-mobile">▾</span>
            </button>
            <transition name="drop">
              <div v-if="userMenuOpen" class="dropdown" @click.stop>
                <div class="dd-head">
                  <p class="dd-name">{{ userStore.profile?.nickname }}</p>
                  <p class="dd-sub">@{{ userStore.profile?.username }}</p>
                </div>
                <router-link to="/user/profile" @click="userMenuOpen = false">个人资料</router-link>
                <router-link to="/user/borrows" @click="userMenuOpen = false">我的借阅</router-link>
                <router-link to="/orders" @click="userMenuOpen = false">我的订单</router-link>
                <router-link to="/user/booklists" @click="userMenuOpen = false">我的书单</router-link>
                <a v-if="userStore.isAdmin" href="http://localhost:5174" target="_blank" rel="noreferrer">
                  进入管理后台
                </a>
                <button class="logout" @click="onLogout">退出登录</button>
              </div>
            </transition>
          </div>
          <div v-else class="auth-btns">
            <router-link to="/auth/login" class="link-login">登录</router-link>
            <router-link :to="{ path: '/auth/register', query: { redirect: route.fullPath } }" class="btn-register">
              注册
            </router-link>
          </div>

          <button class="icon-act hide-pc" @click="mobileSearchOpen = !mobileSearchOpen">🔍</button>
          <button class="icon-act hide-pc" @click="mobileNavOpen = !mobileNavOpen">☰</button>
        </div>
      </div>

      <!-- 移动端展开搜索 -->
      <transition name="drop">
        <div v-if="mobileSearchOpen" class="mobile-search">
          <SearchBar size="lg" />
        </div>
      </transition>
    </div>

    <!-- 第二行：导航条 -->
    <div class="row2 hide-mobile">
      <div class="container r2-inner">
        <div
          class="mega-trigger"
          @mouseenter="megaVisible = true"
          @click="megaVisible = !megaVisible"
        >
          <span class="cat-btn" :class="{ on: megaVisible }">
            <span class="hamb">
              <i></i><i></i><i></i>
            </span>
            全部图书分类
            <span class="cat-arrow">▾</span>
          </span>
          <CategoryMegaMenu :categories="categories" :visible="megaVisible" @close="megaVisible = false" />
        </div>
        <nav class="main-nav">
          <router-link
            v-for="n in navs"
            :key="n.label"
            :to="n.to"
            class="nav-link"
            active-class="on"
          >
            {{ n.label }}
          </router-link>
        </nav>
        <div class="r2-right">
          <router-link to="/orders" class="nav-link plain">我的订单</router-link>
          <router-link to="/user/borrows" class="nav-link plain">读者规则</router-link>
        </div>
      </div>
    </div>

    <!-- 移动端抽屉 -->
    <transition name="drawer">
      <div v-if="mobileNavOpen" class="mobile-drawer hide-pc">
        <div class="md-cats">
          <p class="md-title">图书分类</p>
          <div class="md-chips">
            <router-link
              v-for="c in categories"
              :key="c.id"
              :to="{ path: '/category', query: { categoryId: c.id } }"
              @click="mobileNavOpen = false"
            >
              {{ c.name }}
            </router-link>
          </div>
        </div>
        <div class="md-links">
          <router-link v-for="n in navs" :key="n.label" :to="n.to" @click="mobileNavOpen = false">
            {{ n.label }}
          </router-link>
          <router-link to="/orders" @click="mobileNavOpen = false">我的订单</router-link>
        </div>
      </div>
    </transition>
  </header>
</template>

<style scoped lang="scss">
.app-header {
  position: sticky;
  top: 0;
  z-index: var(--z-header);
  background: var(--c-card);
  box-shadow: 0 2px 14px rgba(94, 72, 43, 0.08);
}

/* 公告条 */
.notice-bar {
  height: 36px;
  background: var(--c-ink);
}
.bar-inner {
  display: flex;
  align-items: center;
  height: 36px;
}
.bar-links {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #b8ac96;
  white-space: nowrap;
  .bl {
    color: #c9bda6;
  }
  .sep {
    opacity: 0.4;
  }
}

/* 第一行 */
.row1 {
  transition: padding 0.25s $ease-out-quint;
}
.r1-inner {
  height: 72px;
  display: flex;
  align-items: center;
  gap: 28px;
  transition: height 0.25s $ease-out-quint;
}
.shrunk .r1-inner {
  height: 60px;
}
.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: none;
}
.seal {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: linear-gradient(135deg, var(--c-brand), #7d2e20);
  color: #f6ead2;
  font-family: var(--font-serif);
  font-size: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 14px rgba(140, 55, 38, 0.35);
  transform: rotate(-3deg);
  transition: transform 0.3s $ease-spring;
  &:hover {
    transform: rotate(3deg) scale(1.05);
  }
}
.logo-text {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
  strong {
    font-size: 22px;
    color: var(--c-ink);
    letter-spacing: 0.06em;
  }
  em {
    font-style: normal;
    font-size: 9px;
    letter-spacing: 0.28em;
    color: var(--c-gold-deep);
  }
}
.search-slot {
  flex: 1;
  max-width: 520px;
  margin: 0 auto;
}
.actions {
  display: flex;
  align-items: center;
  gap: 14px;
  flex: none;
}
.ai-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 36px;
  padding: 0 16px;
  border-radius: var(--r-pill);
  border: 1.5px solid var(--c-gold);
  color: var(--c-gold-deep);
  background: linear-gradient(135deg, #fdf8ec, #f6ead0);
  font-size: 13px;
  font-weight: 600;
  transition: all 0.2s $ease-out-quint;
  .ai-ico {
    animation: sg-spin 9s linear infinite;
    display: inline-block;
  }
  &:hover {
    box-shadow: 0 6px 18px rgba(194, 160, 97, 0.35);
    transform: translateY(-2px);
  }
}
.icon-act {
  position: relative;
  font-size: 19px;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s, transform 0.2s;
  &:hover {
    background: var(--c-paper-deep);
    transform: translateY(-2px);
  }
  .bubble {
    position: absolute;
    top: 0;
    right: 0;
    min-width: 17px;
    height: 17px;
    padding: 0 4px;
    border-radius: 9px;
    background: var(--c-brand);
    color: #fff;
    font-size: 10px;
    font-weight: 700;
    line-height: 17px;
    text-align: center;
    border: 2px solid var(--c-card);
    animation: sg-badge-pop 0.4s $ease-spring;
    &.green {
      background: var(--c-borrow);
    }
    &.orange {
      background: var(--c-sale);
    }
  }
}
#sg-cart-target {
  transition: transform 0.2s;
}

/* 用户菜单 */
.user-menu {
  position: relative;
}
.user-btn {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 4px 8px 4px 4px;
  border-radius: var(--r-pill);
  transition: background 0.2s;
  &:hover {
    background: var(--c-paper-deep);
  }
  .avatar {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: linear-gradient(135deg, var(--c-gold), var(--c-gold-deep));
    color: #fff;
    font-size: 14px;
    font-weight: 600;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .uname {
    font-size: 13px;
    color: var(--c-ink);
    max-width: 84px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .caret {
    font-size: 10px;
    color: var(--c-ink-3);
  }
}
.dropdown {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  width: 178px;
  background: var(--c-card);
  border-radius: var(--r-md);
  box-shadow: var(--sh-pop);
  padding: 6px;
  z-index: var(--z-dropdown);
  a,
  .logout {
    display: block;
    padding: 9px 12px;
    border-radius: var(--r-sm);
    font-size: 13px;
    color: var(--c-ink-2);
    width: 100%;
    text-align: left;
    transition: background 0.15s;
    &:hover {
      background: var(--c-brand-soft);
      color: var(--c-brand);
    }
  }
  .logout {
    color: var(--c-danger);
    border-top: 1px solid var(--c-line-soft);
    border-radius: 0 0 4px 4px;
    margin-top: 4px;
  }
}
.dd-head {
  padding: 10px 12px;
  border-bottom: 1px solid var(--c-line-soft);
  margin-bottom: 4px;
  .dd-name {
    font-weight: 600;
    font-size: 14px;
  }
  .dd-sub {
    font-size: 11px;
    color: var(--c-ink-3);
  }
}
.auth-btns {
  display: flex;
  align-items: center;
  gap: 10px;
  .link-login {
    font-size: 13px;
    color: var(--c-ink-2);
    &:hover {
      color: var(--c-brand);
    }
  }
  .btn-register {
    height: 34px;
    padding: 0 18px;
    border-radius: var(--r-pill);
    background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
    color: #fff;
    font-size: 13px;
    font-weight: 500;
    display: flex;
    align-items: center;
    box-shadow: 0 4px 12px rgba(176, 74, 54, 0.25);
    transition: transform 0.18s, filter 0.18s;
    &:hover {
      color: #fff;
      filter: brightness(1.07);
      transform: translateY(-2px);
    }
  }
}
.mobile-search {
  padding: 0 16px 12px;
  background: var(--c-card);
}

/* 第二行 */
.row2 {
  background: var(--c-paper-deep);
}
.r2-inner {
  height: 40px;
  display: flex;
  align-items: center;
  position: static;
}
.mega-trigger {
  position: relative;
  height: 40px;
  display: flex;
  align-items: center;
}
.cat-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 18px;
  background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.04em;
  cursor: pointer;
  border-radius: 0 0 0 0;
  &.on {
    background: linear-gradient(135deg, #9c3f2d, #76281b);
  }
  .hamb {
    display: inline-flex;
    flex-direction: column;
    gap: 3px;
    i {
      width: 15px;
      height: 2px;
      background: #f3e6d2;
      border-radius: 1px;
    }
  }
  .cat-arrow {
    font-size: 10px;
    transition: transform 0.25s;
  }
  &.on .cat-arrow {
    transform: rotate(180deg);
  }
}
.main-nav {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: 10px;
  flex: 1;
}
.nav-link {
  position: relative;
  padding: 0 14px;
  height: 40px;
  display: flex;
  align-items: center;
  font-size: 14px;
  color: var(--c-ink-2);
  transition: color 0.18s;
  &::after {
    content: '';
    position: absolute;
    bottom: 6px;
    left: 50%;
    width: 0;
    height: 2px;
    background: var(--c-brand);
    border-radius: 1px;
    transition: all 0.25s $ease-out-quint;
    transform: translateX(-50%);
  }
  &:hover,
  &.on {
    color: var(--c-brand);
  }
  &:hover::after,
  &.on::after {
    width: 20px;
  }
  &.plain {
    font-size: 13px;
    color: var(--c-ink-3);
  }
}
.r2-right {
  display: flex;
  gap: 4px;
}

/* 移动端抽屉 */
.mobile-drawer {
  position: fixed;
  top: 96px;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: var(--z-sticky);
  background: var(--c-card);
  padding: 18px 20px;
  overflow-y: auto;
}
.md-title {
  font-size: 12px;
  color: var(--c-ink-3);
  letter-spacing: 0.15em;
  margin-bottom: 10px;
}
.md-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  a {
    padding: 6px 14px;
    border-radius: var(--r-pill);
    background: var(--c-paper-deep);
    font-size: 13px;
    color: var(--c-ink-2);
    &:active {
      background: var(--c-brand-soft);
      color: var(--c-brand);
    }
  }
}
.md-links {
  display: flex;
  flex-direction: column;
  margin-top: 22px;
  border-top: 1px solid var(--c-line-soft);
  a {
    padding: 14px 4px;
    font-size: 15px;
    color: var(--c-ink);
    border-bottom: 1px solid var(--c-line-soft);
  }
}

.drop-enter-active,
.drop-leave-active {
  transition: opacity 0.2s $ease-out-quint, transform 0.2s $ease-out-quint;
}
.drop-enter-from,
.drop-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
.drawer-enter-active,
.drawer-leave-active {
  transition: opacity 0.25s, transform 0.25s $ease-out-quint;
}
.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
  transform: translateX(30px);
}

@media (max-width: $bp-pad) {
  .r1-inner {
    gap: 10px;
  }
  .logo-text em {
    display: none;
  }
  .actions {
    gap: 6px;
    margin-left: auto;
  }
  .icon-act {
    width: 34px;
    height: 34px;
  }
}
</style>
