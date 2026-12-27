<template>
  <div>
    <el-card>
      <template #header>订单详情</template>
      <el-descriptions :column="2" border>
        <el-descriptions-item label="订单号">{{ order?.orderNo || '—' }}</el-descriptions-item>
        <el-descriptions-item label="用户">{{ order?.userNickname || '—' }}</el-descriptions-item>
        <el-descriptions-item label="总金额">{{ order?.totalAmount ?? '—' }}</el-descriptions-item>
        <el-descriptions-item label="支付方式">{{ order?.payMethod || '—' }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <StatusTag v-if="order?.status" :status="order.status" />
          <span v-else>—</span>
        </el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ order?.createTime || '—' }}</el-descriptions-item>
      </el-descriptions>
      <h3 style="margin-top: 24px">订单明细</h3>
      <el-table :data="order?.items || []" border>
        <el-table-column prop="bookTitle" label="图书" />
        <el-table-column prop="quantity" label="数量" width="100" />
        <el-table-column prop="unitPrice" label="单价" width="120" />
      </el-table>
      <div style="margin-top: 16px">
        <el-button @click="onBack">返回</el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import StatusTag from '@/components/StatusTag.vue'
import { orderApi } from '@/api/request/order'
import type { OrderVO } from '@/types'

const route = useRoute()
const router = useRouter()
const order = ref<OrderVO | null>(null)

async function load(): Promise<void> {
  const id = route.params.id as string
  if (!id) return
  try {
    order.value = await orderApi.detail(id)
  } catch {
    // 错误由拦截器提示
  }
}

function onBack(): void {
  router.back()
}

onMounted(load)
</script>
