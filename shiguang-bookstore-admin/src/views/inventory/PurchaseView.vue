<template>
  <div>
    <SearchForm :fields="fields" @submit="onSearch" @reset="onSearch" />
    <ProTable ref="tableRef" :columns="columns" :load-data="loadData">
      <template #status="{ row }">
        <StatusTag :status="row.status" />
      </template>
      <template #type="{ row }">
        <el-tag effect="plain">{{ row.type === 'RETURN' ? '退货' : '采购' }}</el-tag>
      </template>
    </ProTable>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import ProTable, { type ProColumn } from '@/components/ProTable.vue'
import SearchForm from '@/components/SearchForm.vue'
import StatusTag from '@/components/StatusTag.vue'
import { purchaseApi, type PurchaseQuery } from '@/api/request/purchase'
import type { PageQuery, PageResult } from '@/types'

const tableRef = ref<InstanceType<typeof ProTable>>()
const search = ref<Record<string, unknown>>({})

const fields = [
  { prop: 'status', label: '状态' },
  { prop: 'supplierId', label: '供应商ID' }
]

const columns: ProColumn[] = [
  { prop: 'supplierName', label: '供应商', width: 140 },
  { prop: 'bookTitle', label: '图书', minWidth: 160 },
  { prop: 'quantity', label: '数量', width: 90 },
  { prop: 'unitPrice', label: '单价', width: 100 },
  { prop: 'totalPrice', label: '总价', width: 110 },
  { prop: 'type', label: '类型', width: 90, slot: true },
  { prop: 'status', label: '状态', width: 100, slot: true },
  { prop: 'createTime', label: '创建时间', width: 170 }
]

async function loadData(
  query: PageQuery
): Promise<PageResult<Record<string, unknown>>> {
  const res = await purchaseApi.list({
    ...search.value,
    ...query
  } as PurchaseQuery)
  return res as unknown as PageResult<Record<string, unknown>>
}

function onSearch(query: Record<string, unknown>): void {
  search.value = query
  tableRef.value?.refresh()
}
</script>
