<template>
  <div>
    <SearchForm :fields="fields" @submit="onSearch" @reset="onSearch" />
    <ProTable ref="tableRef" :columns="columns" :load-data="loadData">
      <template #status="{ row }">
        <StatusTag :status="row.status" />
      </template>
      <template #action="{ row }">
        <el-button
          v-if="row.status === 'PENDING'"
          link
          type="primary"
          @click="onApprove(row)"
        >
          通过
        </el-button>
        <el-button
          v-if="row.status === 'PENDING'"
          link
          type="danger"
          @click="onReject(row)"
        >
          驳回
        </el-button>
      </template>
    </ProTable>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import ProTable, { type ProColumn } from '@/components/ProTable.vue'
import SearchForm from '@/components/SearchForm.vue'
import StatusTag from '@/components/StatusTag.vue'
import { reviewApi, type ReviewQuery } from '@/api/request/review'
import type { PageQuery, PageResult } from '@/types'

const tableRef = ref<InstanceType<typeof ProTable>>()
const search = ref<Record<string, unknown>>({})

const fields = [
  { prop: 'status', label: '状态' },
  { prop: 'bookId', label: '图书ID' }
]

const columns: ProColumn[] = [
  { prop: 'userNickname', label: '用户', width: 120 },
  { prop: 'rating', label: '评分', width: 90 },
  { prop: 'content', label: '内容', minWidth: 240 },
  { prop: 'status', label: '状态', width: 100, slot: true },
  { prop: 'createTime', label: '时间', width: 170 }
]

async function loadData(
  query: PageQuery
): Promise<PageResult<Record<string, unknown>>> {
  const res = await reviewApi.list({ ...search.value, ...query } as ReviewQuery)
  return res as unknown as PageResult<Record<string, unknown>>
}

function onSearch(query: Record<string, unknown>): void {
  search.value = query
  tableRef.value?.refresh()
}

async function onApprove(row: Record<string, unknown>): Promise<void> {
  try {
    await reviewApi.approve(row.id as string)
    ElMessage.success('已通过')
    tableRef.value?.fetch()
  } catch {
    // 错误由拦截器提示
  }
}

async function onReject(row: Record<string, unknown>): Promise<void> {
  try {
    const { value } = await ElMessageBox.prompt('请输入驳回原因', '驳回', {
      confirmButtonText: '确定',
      cancelButtonText: '取消'
    })
    await reviewApi.reject(row.id as string, value)
    ElMessage.success('已驳回')
    tableRef.value?.fetch()
  } catch {
    // 取消或错误
  }
}
</script>
