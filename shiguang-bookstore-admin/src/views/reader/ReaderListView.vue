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
import { readerApi, type ReaderQuery } from '@/api/request/reader'
import type { PageQuery, PageResult } from '@/types'

const router = useRouter()
const tableRef = ref<InstanceType<typeof ProTable>>()
const search = ref<Record<string, unknown>>({})

const fields = [
  { prop: 'keyword', label: '昵称/手机号' },
  { prop: 'status', label: '状态' }
]

const columns: ProColumn[] = [
  { prop: 'username', label: '用户名', width: 140 },
  { prop: 'nickname', label: '昵称', width: 140 },
  { prop: 'phone', label: '手机号', width: 140 },
  { prop: 'role', label: '角色', width: 100 },
  { prop: 'status', label: '状态', width: 100, slot: true }
]

async function loadData(
  query: PageQuery
): Promise<PageResult<Record<string, unknown>>> {
  const res = await readerApi.list({ ...search.value, ...query } as ReaderQuery)
  return res as unknown as PageResult<Record<string, unknown>>
}

function onSearch(query: Record<string, unknown>): void {
  search.value = query
  tableRef.value?.refresh()
}

function onDetail(row: Record<string, unknown>): void {
  router.push(`/reader/detail/${row.id}`)
}
</script>
