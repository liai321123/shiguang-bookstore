<template>
  <div>
    <div class="toolbar">
      <el-button type="primary" @click="onCreate">新增图书</el-button>
    </div>
    <SearchForm :fields="fields" @submit="onSearch" @reset="onSearch" />
    <ProTable ref="tableRef" :columns="columns" :load-data="loadData">
      <template #status="{ row }">
        <StatusTag :status="row.status" />
      </template>
      <template #action="{ row }">
        <el-button link type="primary" @click="onEdit(row)">编辑</el-button>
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
import { bookApi, type BookQuery } from '@/api/request/book'
import type { PageQuery, PageResult } from '@/types'

const router = useRouter()
const tableRef = ref<InstanceType<typeof ProTable>>()
const search = ref<Record<string, unknown>>({})

const fields = [
  { prop: 'keyword', label: '书名/ISBN' },
  { prop: 'status', label: '状态' }
]

const columns: ProColumn[] = [
  { prop: 'title', label: '书名', minWidth: 160 },
  { prop: 'isbn', label: 'ISBN', width: 140 },
  { prop: 'author', label: '作者', width: 120 },
  { prop: 'publisher', label: '出版社', width: 140 },
  { prop: 'price', label: '价格', width: 100 },
  { prop: 'stockSale', label: '可售库存', width: 100 },
  { prop: 'status', label: '状态', width: 100, slot: true }
]

async function loadData(
  query: PageQuery
): Promise<PageResult<Record<string, unknown>>> {
  const res = await bookApi.list({ ...search.value, ...query } as BookQuery)
  return res as unknown as PageResult<Record<string, unknown>>
}

function onSearch(query: Record<string, unknown>): void {
  search.value = query
  tableRef.value?.refresh()
}

function onCreate(): void {
  // 不带 id 进入编辑页即为新增态，保存时走 bookApi.create
  router.push('/book/edit')
}

function onEdit(row: Record<string, unknown>): void {
  router.push(`/book/edit/${row.id}`)
}
</script>

<style scoped lang="scss">
.toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 12px;
}
</style>
