<template>
  <div>
    <SearchForm :fields="fields" @submit="onSearch" @reset="onSearch" />
    <ProTable ref="tableRef" :columns="columns" :load-data="loadData">
      <template #action>
        <el-button link type="primary">编辑</el-button>
      </template>
    </ProTable>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import ProTable, { type ProColumn } from '@/components/ProTable.vue'
import SearchForm from '@/components/SearchForm.vue'
import { supplierApi, type SupplierQuery } from '@/api/request/supplier'
import type { PageQuery, PageResult } from '@/types'

const tableRef = ref<InstanceType<typeof ProTable>>()
const search = ref<Record<string, unknown>>({})

const fields = [{ prop: 'keyword', label: '供应商名称' }]

const columns: ProColumn[] = [
  { prop: 'name', label: '名称', minWidth: 160 },
  { prop: 'contact', label: '联系人', width: 120 },
  { prop: 'phone', label: '电话', width: 140 },
  { prop: 'address', label: '地址', minWidth: 200 }
]

async function loadData(
  query: PageQuery
): Promise<PageResult<Record<string, unknown>>> {
  const res = await supplierApi.list({
    ...search.value,
    ...query
  } as SupplierQuery)
  return res as unknown as PageResult<Record<string, unknown>>
}

function onSearch(query: Record<string, unknown>): void {
  search.value = query
  tableRef.value?.refresh()
}
</script>
