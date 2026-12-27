import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'

// 扩展路由元信息类型
declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    requiresAdmin?: boolean
    title?: string
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/login/LoginView.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    component: () => import('@/layouts/AdminLayout.vue'),
    redirect: '/dashboard',
    meta: { requiresAuth: true, requiresAdmin: true },
    children: [
      { path: 'dashboard', name: 'dashboard', component: () => import('@/views/dashboard/DashboardView.vue'), meta: { title: '工作台' } },
      { path: 'book/list', name: 'bookList', component: () => import('@/views/book/BookListView.vue'), meta: { title: '图书列表' } },
      { path: 'book/edit/:id?', name: 'bookEdit', component: () => import('@/views/book/BookEditView.vue'), meta: { title: '图书编辑' } },
      { path: 'book/category', name: 'bookCategory', component: () => import('@/views/book/CategoryTreeView.vue'), meta: { title: '分类管理' } },
      { path: 'book/import-export', name: 'bookImportExport', component: () => import('@/views/book/ImportExportView.vue'), meta: { title: '导入导出' } },
      { path: 'inventory/stock', name: 'inventoryStock', component: () => import('@/views/inventory/StockView.vue'), meta: { title: '库存查询' } },
      { path: 'inventory/warning', name: 'inventoryWarning', component: () => import('@/views/inventory/WarningView.vue'), meta: { title: '库存预警' } },
      { path: 'inventory/purchase', name: 'inventoryPurchase', component: () => import('@/views/inventory/PurchaseView.vue'), meta: { title: '采购单' } },
      { path: 'inventory/supplier', name: 'inventorySupplier', component: () => import('@/views/inventory/SupplierView.vue'), meta: { title: '供应商' } },
      { path: 'order/list', name: 'orderList', component: () => import('@/views/order/OrderListView.vue'), meta: { title: '订单列表' } },
      { path: 'order/detail/:id', name: 'orderDetail', component: () => import('@/views/order/OrderDetailView.vue'), meta: { title: '订单详情' } },
      { path: 'borrow/record', name: 'borrowRecord', component: () => import('@/views/borrow/BorrowRecordView.vue'), meta: { title: '借阅记录' } },
      { path: 'borrow/overdue', name: 'borrowOverdue', component: () => import('@/views/borrow/OverdueView.vue'), meta: { title: '逾期管理' } },
      { path: 'borrow/reservation', name: 'borrowReservation', component: () => import('@/views/borrow/ReservationView.vue'), meta: { title: '预约管理' } },
      { path: 'reader/list', name: 'readerList', component: () => import('@/views/reader/ReaderListView.vue'), meta: { title: '读者列表' } },
      { path: 'reader/detail/:id', name: 'readerDetail', component: () => import('@/views/reader/ReaderDetailView.vue'), meta: { title: '读者详情' } },
      { path: 'review/audit', name: 'reviewAudit', component: () => import('@/views/review/ReviewAuditView.vue'), meta: { title: '评论审核' } },
      { path: 'banner', name: 'banner', component: () => import('@/views/banner/BannerView.vue'), meta: { title: '运营位' } },
      { path: 'health', name: 'health', component: () => import('@/views/health/HealthView.vue'), meta: { title: '健康度报告' } }
    ]
  },
  { path: '/:pathMatch(.*)*', name: 'notFound', component: () => import('@/views/NotFound.vue') }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 全局前置守卫：无 token 跳登录；非 ADMIN 拒绝进入
router.beforeEach((to) => {
  const userStore = useUserStore()
  // 登录页直接放行
  if (to.meta.requiresAuth === false) return true
  // 无 token 跳登录
  if (!userStore.token) {
    ElMessage.warning('请先登录')
    return '/login'
  }
  // 需要 ADMIN：已加载 profile 且非 ADMIN 才拒绝（profile 未加载时放行，避免刷新锁死）
  if (to.meta.requiresAdmin && userStore.profile && userStore.profile.role !== 'ADMIN') {
    ElMessage.error('无权限访问')
    userStore.logout()
    return '/login'
  }
  return true
})

export default router
