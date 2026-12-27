<template>
  <div>
    <SearchForm :fields="fields" @submit="onSearch" @reset="onSearch" />
    <ProTable ref="tableRef" :columns="columns" :load-data="loadData">
      <template #status="{ row }">
        <StatusTag :status="row.status" />
      </template>
      <template #action="{ row }">
        <el-button
          v-if="row.status === 'BORROWING'"
          link
          type="primary"
          @click="onReturn(row)"
        >
          归还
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
import { borrowApi, type BorrowQuery } from '@/api/request/borrow'
import type { PageQuery, PageResult } from '@/types'

const tableRef = ref<InstanceType<typeof ProTable>>()
const search = ref<Record<string, unknown>>({})

const fields = [
  { prop: 'keyword', label: '书名/用户' },
  { prop: 'status', label: '状态' }
]

const columns: ProColumn[] = [
  { prop: 'bookTitle', label: '图书', minWidth: 160 },
  { prop: 'userNickname', label: '读者', width: 120 },
  { prop: 'borrowTime', label: '借阅时间', width: 170 },
  { prop: 'dueTime', label: '应还时间', width: 170 },
  { prop: 'returnTime', label: '归还时间', width: 170 },
  { prop: 'status', label: '状态', width: 100, slot: true }
]

async function loadData(
  query: PageQuery
): Promise<PageResult<Record<string, unknown>>> {
  const res = await borrowApi.list({ ...search.value, ...query } as BorrowQuery)
  return res as unknown as PageResult<Record<string, unknown>>
}

function onSearch(query: Record<string, unknown>): void {
  search.value = query
  tableRef.value?.refresh()
}

async function onReturn(row: Record<string, unknown>): Promise<void> {
  try {
    await borrowApi.returnBook(row.id as string)
    ElMessage.success('归还成功')
    tableRef.value?.fetch()
  } catch {
    // 错误由拦截器提示
  }
}
</script>
