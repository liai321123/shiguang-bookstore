<template>
  <div>
    <SearchForm :fields="fields" @submit="onSearch" @reset="onSearch" />
    <ProTable ref="tableRef" :columns="columns" :load-data="loadData">
      <template #status="{ row }">
        <StatusTag :status="row.status" />
      </template>
      <template #action="{ row }">
        <el-button link type="primary" @click="onAdjust(row)">调整</el-button>
      </template>
    </ProTable>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import ProTable, { type ProColumn } from '@/components/ProTable.vue'
import SearchForm from '@/components/SearchForm.vue'
import StatusTag from '@/components/StatusTag.vue'
import { inventoryApi, type StockQuery } from '@/api/request/inventory'
import type { PageQuery, PageResult } from '@/types'

const tableRef = ref<InstanceType<typeof ProTable>>()
const search = ref<Record<string, unknown>>({})

const fields = [{ prop: 'keyword', label: '书名' }]

const columns: ProColumn[] = [
  { prop: 'title', label: '书名', minWidth: 160 },
  { prop: 'isbn', label: 'ISBN', width: 140 },
  { prop: 'stockBorrow', label: '可借库存', width: 100 },
  { prop: 'stockSale', label: '可售库存', width: 100 },
  { prop: 'status', label: '状态', width: 100, slot: true }
]

async function loadData(
  query: PageQuery
): Promise<PageResult<Record<string, unknown>>> {
  const res = await inventoryApi.stockList({
    ...search.value,
    ...query
  } as StockQuery)
  return res as unknown as PageResult<Record<string, unknown>>
}

function onSearch(query: Record<string, unknown>): void {
  search.value = query
  tableRef.value?.refresh()
}

function onAdjust(_row: Record<string, unknown>): void {
  ElMessage.info('库存调整弹窗（M1 占位）')
}
</script>
