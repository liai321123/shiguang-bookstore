<template>
  <div>
    <el-card>
      <template #header>图书导入导出</template>

      <!-- 上传区：拖拽 + 点击 -->
      <el-upload
        drag
        action="#"
        :auto-upload="false"
        :show-file-list="false"
        accept=".xlsx,.xls"
        :on-change="onFileChange"
      >
        <el-icon class="el-icon--upload"><upload-filled /></el-icon>
        <div class="el-upload__text">将 Excel 文件拖到此处，或<em>点击选择</em></div>
        <template #tip>
          <div class="el-upload__tip">仅支持 .xlsx / .xls 格式，请先下载模板填写</div>
        </template>
      </el-upload>

      <!-- 操作按钮 -->
      <div style="margin-top: 16px">
        <el-button type="primary" :loading="downloadingTemplate" @click="downloadTemplate">
          下载导入模板
        </el-button>
      </div>
    </el-card>

    <!-- 导出区 -->
    <el-card style="margin-top: 16px">
      <template #header>导出图书</template>

      <el-form :inline="true" :model="exportQuery">
        <el-form-item label="关键词">
          <el-input
            v-model="exportQuery.keyword"
            placeholder="书名/作者/ISBN"
            clearable
            style="width: 220px"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="exportQuery.status" placeholder="全部" clearable style="width: 140px">
            <el-option label="上架" value="ON_SHELF" />
            <el-option label="下架" value="OFF_SHELF" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-checkbox v-model="exportQuery.lowStock">仅低库存</el-checkbox>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="exporting" @click="onExport">
            导出 Excel
          </el-button>
        </el-form-item>
      </el-form>

      <div class="el-upload__tip" style="margin-top: 8px">
        提示：所有筛选条件均可空，全空时导出全量图书。
      </div>
    </el-card>

    <!-- 导入结果弹窗 -->
    <el-dialog v-model="resultVisible" title="导入结果" width="600px">
      <el-result
        :icon="result.successCount === result.total ? 'success' : 'warning'"
        :title="result.successCount === result.total ? '全部导入成功' : '部分导入失败'"
        :sub-title="`共 ${result.total} 条，成功 ${result.successCount} 条，失败 ${result.errors.length} 条`"
      />
      <el-table
        v-if="result.errors.length > 0"
        :data="result.errors"
        size="small"
        border
        max-height="300"
      >
        <el-table-column prop="row" label="行号" width="70" />
        <el-table-column prop="isbn" label="ISBN" width="160" />
        <el-table-column prop="title" label="书名" show-overflow-tooltip />
        <el-table-column prop="reason" label="失败原因" show-overflow-tooltip />
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { ElMessage, ElLoading } from 'element-plus'
import { UploadFilled } from '@element-plus/icons-vue'
import { bookApi, type BookImportResult, type BookExportQuery } from '@/api/request/book'

const resultVisible = ref(false)
const result = reactive<BookImportResult>({
  total: 0,
  successCount: 0,
  failCount: 0,
  errors: []
})

const exportQuery = reactive<BookExportQuery>({
  keyword: '',
  status: '',
  lowStock: false
})
const exporting = ref(false)
const downloadingTemplate = ref(false)

/** 用临时 a 标签触发浏览器下载（createObjectURL 用完必须 revoke，防内存泄漏） */
function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/** 选择文件后触发：直接调用后端导入接口 */
async function onFileChange(uploadFile: { raw: File }) {
  const file = uploadFile.raw
  if (!file) return

  // 简单校验扩展名
  const ext = file.name.split('.').pop()?.toLowerCase()
  if (ext !== 'xlsx' && ext !== 'xls') {
    ElMessage.error('请选择 .xlsx 或 .xls 文件')
    return
  }

  const loading = ElLoading.service({ text: '正在导入，请稍候...', lock: true })
  try {
    const res = await bookApi.import(file)
    result.total = res.total
    result.successCount = res.successCount
    result.errors = res.errors || []
    resultVisible.value = true

    if (res.successCount === res.total) {
      ElMessage.success(`成功导入 ${res.successCount} 条图书`)
    } else {
      ElMessage.warning(`成功 ${res.successCount} 条，失败 ${(res.errors || []).length} 条`)
    }
  } catch {
    // 错误已由 axios 响应拦截器统一弹出
  } finally {
    loading.close()
  }
}

/** 下载导入模板：走 axios（带 token）拿 blob，与导出同一条下载链路 */
async function downloadTemplate() {
  downloadingTemplate.value = true
  try {
    const { blob, filename } = await bookApi.downloadTemplate()
    triggerDownload(blob, filename)
  } catch {
    // 错误已由 axios 响应拦截器统一弹出
  } finally {
    downloadingTemplate.value = false
  }
}

/** 导出图书：调后端 /export 拿 blob，触发浏览器下载 */
async function onExport() {
  exporting.value = true
  try {
    // 清掉空字符串/undefined，避免发空参数让后端误解
    const query: BookExportQuery = {}
    if (exportQuery.keyword?.trim()) query.keyword = exportQuery.keyword.trim()
    if (exportQuery.status) query.status = exportQuery.status
    if (exportQuery.lowStock) query.lowStock = true

    const { blob, filename } = await bookApi.exportBooks(query)
    triggerDownload(blob, filename)

    ElMessage.success(`导出成功：${filename}`)
  } catch {
    // 错误已由 axios 响应拦截器统一弹出
  } finally {
    exporting.value = false
  }
}
</script>

<style scoped lang="scss">
:deep(.el-upload-dragger) {
  padding: 30px 0;
}
</style>
