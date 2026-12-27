// 路由表：覆盖所有 views，meta.requiresAuth 标注 /user/*
import {
  createRouter,
  createWebHistory,
  type RouteRecordRaw
} from 'vue-router'

const PortalLayout = () => import('@/layouts/PortalLayout.vue')
const BlankLayout = () => import('@/layouts/BlankLayout.vue')

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: PortalLayout,
    children: [
      { path: '', name: 'home', component: () => import('@/views/home/HomeView.vue'), meta: { title: '首页' } },
      { path: 'search', name: 'search', component: () => import('@/views/search/SearchView.vue'), meta: { title: '搜索' } },
      { path: 'category', name: 'category', component: () => import('@/views/category/CategoryView.vue'), meta: { title: '分类' } },
      { path: 'book/:id', name: 'book-detail', component: () => import('@/views/book/BookDetailView.vue'), meta: { title: '图书详情' } },
      { path: 'cart', name: 'cart', component: () => import('@/views/cart/CartView.vue'), meta: { title: '购物车', requiresAuth: true } },
      { path: 'checkout', name: 'checkout', component: () => import('@/views/checkout/CheckoutView.vue'), meta: { title: '结算', requiresAuth: true } },
      { path: 'orders', name: 'orders', component: () => import('@/views/order/OrderListView.vue'), meta: { title: '我的订单', requiresAuth: true } },
      { path: 'ai/chat', name: 'ai-chat', component: () => import('@/views/ai/AiChatView.vue'), meta: { title: 'AI 书童' } },
      {
        path: 'user',
        meta: { requiresAuth: true },
        children: [
          { path: 'profile', name: 'user-profile', component: () => import('@/views/user/ProfileView.vue'), meta: { title: '个人资料' } },
          { path: 'portrait', name: 'user-portrait', component: () => import('@/views/user/PortraitView.vue'), meta: { title: '阅读画像' } },
          { path: 'borrows', name: 'user-borrows', component: () => import('@/views/user/BorrowsView.vue'), meta: { title: '我的借阅' } },
          { path: 'orders', name: 'user-orders', component: () => import('@/views/user/OrdersView.vue'), meta: { title: '订单管理' } },
          { path: 'booklists', name: 'user-booklists', component: () => import('@/views/user/BooklistsView.vue'), meta: { title: '我的书单' } },
          { path: 'messages', name: 'user-messages', component: () => import('@/views/user/MessagesView.vue'), meta: { title: '消息中心' } }
        ]
      }
    ]
  },
  {
    path: '/auth',
    component: BlankLayout,
    children: [
      { path: 'login', name: 'login', component: () => import('@/views/auth/login.vue'), meta: { title: '登录' } },
      { path: 'register', name: 'register', component: () => import('@/views/auth/register.vue'), meta: { title: '注册' } }
    ]
  },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFound.vue') }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  }
})

// 全局守卫：requiresAuth 且未登录 → 跳转登录（带 redirect）
router.beforeEach((to) => {
  if (!to.meta.requiresAuth) return true
  // 动态读取 token，避免直接依赖 store 造成循环
  const token = localStorage.getItem('sg_token')
  if (token) return true
  const redirect = to.fullPath
  return {
    path: '/auth/login',
    query: { redirect: encodeURIComponent(redirect) }
  }
})

export default router
