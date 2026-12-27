<script setup lang="ts">
// 个人中心 - 订单管理：复用订单列表组件
import UserSideNav from '@/components/layout/UserSideNav.vue'
import OrderListView from '@/views/order/OrderListView.vue'
</script>

<template>
  <div class="user-page container">
    <UserSideNav />
    <div class="user-content">
      <OrderListView embedded />
    </div>
  </div>
</template>

<style scoped lang="scss">
.user-page {
  display: grid;
  grid-template-columns: 220px 1fr;
  gap: 20px;
  padding-top: 26px;
  padding-bottom: 44px;
  align-items: start;
}
.user-content {
  min-width: 0;
  :deep(.orders-view) {
    padding: 0;
  }
}
@media (max-width: $bp-pad) {
  .user-page {
    grid-template-columns: 1fr;
  }
}
</style>
