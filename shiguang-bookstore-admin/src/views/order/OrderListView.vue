<template>
  <div>
    <SearchForm :fields="fields" @submit="onSearch" @reset="onSearch" />
    <ProTable ref="tableRef" :columns="columns" :load-data="loadData">
      <template #status="{ row }">
        <StatusTag :status="row.status" />
      </template>
      <template #action="{ row }">
        <el-button link type="primary" @click="onDetail(row)">详情</el-button>
      </template>
    </ProTable>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import ProTable, { type ProColumn } from '@/components/ProTable.vue'
import SearchForm from '@/components/SearchForm.vue'
import StatusTag from '@/components/StatusTag.vue'
import { orderApi, type OrderQuery } from '@/api/request/order'
import type { PageQuery, PageResult } from '@/types'

const router = useRouter()
const tableRef = ref<InstanceType<typeof ProTable>>()
const search = ref<Record<string, unknown>>({})

const fields = [
  { prop: 'keyword', label: '订单号/用户' },
  { prop: 'status', label: '状态' }
]

const columns: ProColumn[] = [
  { prop: 'orderNo', label: '订单号', width: 180 },
  { prop: 'userNickname', label: '用户', width: 120 },
  { prop: 'totalAmount', label: '总金额', width: 110 },
  { prop: 'payMethod', label: '支付方式', width: 110 },
  { prop: 'status', label: '状态', width: 100, slot: true },
  { prop: 'createTime', label: '创建时间', width: 170 }
]

async function loadData(
  query: PageQuery
): Promise<PageResult<Record<string, unknown>>> {
  const res = await orderApi.list({ ...search.value, ...query } as OrderQuery)
  return res as unknown as PageResult<Record<string, unknown>>
}

function onSearch(query: Record<string, unknown>): void {
  search.value = query
  tableRef.value?.refresh()
}

function onDetail(row: Record<string, unknown>): void {
  router.push(`/order/detail/${row.id}`)
}
</script>
