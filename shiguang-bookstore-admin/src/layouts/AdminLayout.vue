<template>
  <el-container class="admin-layout">
    <el-aside :width="sidebarWidth" class="admin-layout__aside">
      <div class="admin-layout__logo">时光书店管理后台</div>
      <el-menu
        :default-active="activeMenu"
        :collapse="collapsed"
        :router="true"
        background-color="#001529"
        text-color="#c9d1d9"
        active-text-color="#ffffff"
      >
        <el-menu-item index="/dashboard">
          <span>工作台</span>
        </el-menu-item>
        <el-sub-menu index="book">
          <template #title><span>图书管理</span></template>
          <el-menu-item index="/book/list">图书列表</el-menu-item>
          <el-menu-item index="/book/category">分类管理</el-menu-item>
          <el-menu-item index="/book/import-export">导入导出</el-menu-item>
        </el-sub-menu>
        <el-sub-menu index="inventory">
          <template #title><span>库存与采购</span></template>
          <el-menu-item index="/inventory/stock">库存查询</el-menu-item>
          <el-menu-item index="/inventory/warning">库存预警</el-menu-item>
          <el-menu-item index="/inventory/purchase">采购单</el-menu-item>
          <el-menu-item index="/inventory/supplier">供应商</el-menu-item>
        </el-sub-menu>
        <el-sub-menu index="order">
          <template #title><span>订单管理</span></template>
          <el-menu-item index="/order/list">订单列表</el-menu-item>
        </el-sub-menu>
        <el-sub-menu index="borrow">
          <template #title><span>借阅管理</span></template>
          <el-menu-item index="/borrow/record">借阅记录</el-menu-item>
          <el-menu-item index="/borrow/overdue">逾期管理</el-menu-item>
          <el-menu-item index="/borrow/reservation">预约管理</el-menu-item>
        </el-sub-menu>
        <el-menu-item index="/reader/list">
          <span>读者管理</span>
        </el-menu-item>
        <el-menu-item index="/review/audit">
          <span>评论审核</span>
        </el-menu-item>
        <el-menu-item index="/banner">
          <span>运营位（M2）</span>
        </el-menu-item>
        <el-menu-item index="/health">
          <span>健康度报告（M3）</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="admin-layout__header">
        <div class="admin-layout__collapse" @click="collapsed = !collapsed">☰</div>
        <el-breadcrumb separator="/">
          <el-breadcrumb-item :to="{ path: '/dashboard' }">首页</el-breadcrumb-item>
          <el-breadcrumb-item v-if="currentTitle">{{ currentTitle }}</el-breadcrumb-item>
        </el-breadcrumb>
        <div class="admin-layout__user">
          <span>{{ nickname }}</span>
          <el-button link type="primary" @click="onLogout">退出</el-button>
        </div>
      </el-header>
      <el-main class="admin-layout__main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const collapsed = ref(false)
const sidebarWidth = computed(() => (collapsed.value ? '64px' : '220px'))
const activeMenu = computed(() => route.path)
const currentTitle = computed(() => (route.meta.title as string) || '')
const nickname = computed(
  () => userStore.profile?.nickname || userStore.profile?.username || '管理员'
)

function onLogout(): void {
  userStore.logout()
  router.replace('/login')
}
</script>

<style scoped lang="scss">
.admin-layout {
  height: 100%;
  &__aside {
    background-color: #001529;
    overflow-x: hidden;
    transition: width 0.2s;
  }
  &__logo {
    height: $admin-header-height;
    line-height: $admin-header-height;
    color: #ffffff;
    text-align: center;
    font-size: 16px;
    font-weight: 600;
    white-space: nowrap;
  }
  &__header {
    display: flex;
    align-items: center;
    gap: 16px;
    background: #ffffff;
    border-bottom: 1px solid $admin-border-color;
    height: $admin-header-height;
  }
  &__collapse {
    cursor: pointer;
    font-size: 18px;
  }
  &__user {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  &__main {
    padding: $admin-content-padding;
    background: $admin-bg-color;
  }
}

:deep(.el-menu) {
  border-right: none;
}
</style>
