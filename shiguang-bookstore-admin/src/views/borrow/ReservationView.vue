<template>
  <div>
    <SearchForm :fields="fields" @submit="onSearch" @reset="onSearch" />
    <ProTable ref="tableRef" :columns="columns" :load-data="loadData">
      <template #status="{ row }">
        <StatusTag :status="row.status" />
      </template>
      <template #type="{ row }">
        <el-tag effect="plain">{{ row.type === 'BORROW' ? '借阅' : '到店' }}</el-tag>
      </template>
      <template #action="{ row }">
        <el-button
          v-if="row.status === 'PENDING'"
          link
          type="primary"
          @click="onFulfill(row)"
        >
          处理
        </el-button>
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
import { reservationApi, type ReservationQuery } from '@/api/request/reservation'
import type { PageQuery, PageResult } from '@/types'

const tableRef = ref<InstanceType<typeof ProTable>>()
const search = ref<Record<string, unknown>>({})

const fields = [
  { prop: 'status', label: '状态' },
  { prop: 'type', label: '类型' }
]

const columns: ProColumn[] = [
  { prop: 'bookTitle', label: '图书', minWidth: 160 },
  { prop: 'userNickname', label: '读者', width: 120 },
  { prop: 'type', label: '类型', width: 90, slot: true },
  { prop: 'status', label: '状态', width: 100, slot: true },
  { prop: 'createTime', label: '创建时间', width: 170 }
]

async function loadData(
  query: PageQuery
): Promise<PageResult<Record<string, unknown>>> {
  const res = await reservationApi.list({
    ...search.value,
    ...query
  } as ReservationQuery)
  return res as unknown as PageResult<Record<string, unknown>>
}

function onSearch(query: Record<string, unknown>): void {
  search.value = query
  tableRef.value?.refresh()
}

async function onFulfill(row: Record<string, unknown>): Promise<void> {
  try {
    await reservationApi.fulfill(row.id as string)
    ElMessage.success('已处理')
    tableRef.value?.fetch()
  } catch {
    // 错误由拦截器提示
  }
}
</script>
