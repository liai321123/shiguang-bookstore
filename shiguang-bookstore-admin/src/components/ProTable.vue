<template>
  <div class="pro-table">
    <el-table :data="rows" v-loading="loading" border stripe style="width: 100%">
      <el-table-column
        v-for="col in columns"
        :key="col.prop"
        :prop="col.prop"
        :label="col.label"
        :width="col.width"
        :min-width="col.minWidth"
        :fixed="col.fixed"
      >
        <template v-if="col.slot" #default="scope">
          <slot :name="col.prop" :row="scope.row" :index="scope.$index" />
        </template>
      </el-table-column>
      <el-table-column v-if="$slots.action" label="操作" fixed="right" width="180">
        <template #default="scope">
          <slot name="action" :row="scope.row" :index="scope.$index" />
        </template>
      </el-table-column>
    </el-table>
    <div class="pro-table__pagination">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :page-sizes="pageSizes"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        background
        @current-change="fetch"
        @size-change="onSizeChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import type { PageQuery, PageResult } from '@/types'

export interface ProColumn {
  prop: string
  label: string
  width?: number | string
  minWidth?: number | string
  fixed?: 'left' | 'right' | boolean
  slot?: boolean
}

const props = withDefaults(
  defineProps<{
    columns: ProColumn[]
    // 加载数据：接收分页参数，返回分页结果
    loadData: (query: PageQuery) => Promise<PageResult<Record<string, unknown>>>
    pageSizes?: number[]
    immediate?: boolean
  }>(),
  {
    pageSizes: () => [10, 20, 50, 100],
    immediate: true
  }
)

const rows = ref<Record<string, unknown>[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const loading = ref(false)

async function fetch(): Promise<void> {
  loading.value = true
  try {
    const res = await props.loadData({ page: page.value, pageSize: pageSize.value })
    rows.value = res.list as Record<string, unknown>[]
    total.value = res.total
  } finally {
    loading.value = false
  }
}

function onSizeChange(size: number): void {
  pageSize.value = size
  page.value = 1
  fetch()
}

// 回到第一页并重新拉取
function refresh(): void {
  page.value = 1
  fetch()
}

defineExpose({ refresh, fetch })

onMounted(() => {
  if (props.immediate) fetch()
})
</script>

<style scoped lang="scss">
.pro-table {
  &__pagination {
    display: flex;
    justify-content: flex-end;
    margin-top: 16px;
  }
}
</style>
