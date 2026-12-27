<template>
  <div>
    <el-card v-loading="loading">
      <template #header>{{ isEdit ? '编辑图书' : '新增图书' }}</template>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" style="max-width: 720px">
        <el-form-item label="ISBN" prop="isbn">
          <el-input v-model="form.isbn" placeholder="10 位或 13 位纯数字" clearable />
        </el-form-item>
        <el-form-item label="书名"><el-input v-model="form.title" /></el-form-item>
        <el-form-item label="作者"><el-input v-model="form.author" /></el-form-item>
        <el-form-item label="出版社"><el-input v-model="form.publisher" /></el-form-item>
        <el-form-item label="出版年份">
          <el-input-number v-model="form.publishYear" :min="1900" :max="2100" />
        </el-form-item>
        <el-form-item label="分类" prop="categoryId">
          <el-select
            v-model="form.categoryId"
            placeholder="请选择分类"
            filterable
            clearable
            style="width: 260px"
          >
            <el-option
              v-for="item in categoryOptions"
              :key="item.id"
              :label="item.label"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="标签">
          <el-select
            v-model="form.tags"
            multiple
            filterable
            allow-create
            default-first-option
            placeholder="输入后回车创建标签"
            style="width: 100%"
          >
            <el-option v-for="tag in form.tags" :key="tag" :label="tag" :value="tag" />
          </el-select>
        </el-form-item>
        <el-form-item label="价格">
          <el-input-number v-model="form.price" :min="0" :precision="2" />
        </el-form-item>
        <el-form-item label="可借库存">
          <el-input-number v-model="form.stockBorrow" :min="0" />
        </el-form-item>
        <el-form-item label="可售库存">
          <el-input-number v-model="form.stockSale" :min="0" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="form.status" style="width: 160px">
            <el-option label="在售" value="ON_SHELF" />
            <el-option label="下架" value="OFF_SHELF" />
          </el-select>
        </el-form-item>
        <el-form-item label="封面">
          <UploadCover v-model="form.cover" :id="id" />
        </el-form-item>
        <el-form-item label="简介">
          <el-input v-model="form.description" type="textarea" :rows="4" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="saving" :disabled="loading" @click="onSave">保存</el-button>
          <el-button @click="onBack">返回</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import UploadCover from '@/components/UploadCover.vue'
import { bookApi, type BookSavePayload } from '@/api/request/book'
import { categoryApi } from '@/api/request/category'
import type { CategoryVO } from '@/types'

const route = useRoute()
const router = useRouter()
const id = computed(() => (route.params.id as string) || '')
const isEdit = computed(() => !!id.value)
const saving = ref(false)
const loading = ref(false)
const formRef = ref<FormInstance>()
// 详情接口返回的原始 ISBN 快照，与表单隔离：仅用于保存时判断用户是否改动了 ISBN
const originalIsbn = ref('')

/** 分类下拉选项：id 为字符串（与表单 categoryId 类型一致），label 用全角空格体现层级 */
interface CategoryOption {
  id: string
  label: string
}
const categoryOptions = ref<CategoryOption[]>([])

/**
 * 分类树（契约：CategoryVO[]，parentId=0 为一级分类，见 TDD §9.1）→ 扁平下拉选项，
 * 用全角空格体现层级。id 已由后端序列化为 string，与表单 categoryId 类型一致。
 */
function flattenCategoryTree(nodes: CategoryVO[], depth = 0, out: CategoryOption[] = []): CategoryOption[] {
  for (const node of nodes) {
    out.push({ id: node.id, label: `${'　'.repeat(depth)}${node.name}` })
    flattenCategoryTree(node.children, depth + 1, out)
  }
  return out
}

async function loadCategories(): Promise<void> {
  try {
    categoryOptions.value = flattenCategoryTree(await categoryApi.tree())
  } catch {
    // 错误由 http 拦截器统一提示
  }
}

onMounted(() => void loadCategories())

// ISBN 校验：必填且只能是 10 位或 13 位纯数字（与后端导入模板的规则保持一致）
const rules: FormRules = {
  isbn: [
    { required: true, message: '请输入 ISBN', trigger: 'blur' },
    {
      pattern: /^\d{10}$|^\d{13}$/,
      message: 'ISBN 格式不正确，应为 10 位或 13 位纯数字',
      trigger: 'blur'
    }
  ]
}

const form = reactive<BookSavePayload>({
  isbn: '',
  title: '',
  author: '',
  publisher: '',
  publishYear: new Date().getFullYear(),
  categoryId: '',
  tags: [],
  cover: '',
  price: 0,
  stockBorrow: 0,
  stockSale: 0,
  status: 'ON_SHELF',
  description: ''
})

/**
 * 编辑态拉取图书详情并回填表单。
 * GET /api/admin/books/{id}，不带请求体，返回的 book 实体经 http 拦截器解包后即为 detail。
 */
async function loadDetail(): Promise<void> {
  if (!id.value) return
  loading.value = true
  try {
    const detail = await bookApi.detail(id.value)
    // 留存原始 ISBN 快照（与表单隔离），供保存时判断 ISBN 是否被改动
    originalIsbn.value = detail.isbn
    // 只回填表单用到的字段，避免把 categoryName / similarBooks 等无关字段混进后续的更新请求
    form.isbn = detail.isbn
    form.title = detail.title
    form.author = detail.author
    form.publisher = detail.publisher
    form.publishYear = detail.publishYear
    // 契约（TDD §6.5）：Long 型 id 一律序列化为 string，可直接与下拉选项的 value 严格匹配
    form.categoryId = detail.categoryId ?? ''
    form.tags = detail.tags ?? []
    form.cover = detail.cover ?? ''
    form.price = detail.price
    form.stockBorrow = detail.stockBorrow
    form.stockSale = detail.stockSale
    form.status = detail.status
    form.description = detail.description ?? ''
  } catch {
    // 错误由 http 拦截器统一提示
  } finally {
    loading.value = false
  }
}

// 编辑态（带 id）进入即请求；新增态不请求。监听 id 变化以覆盖"编辑 A → 编辑 B"的复用场景
watch(id, () => void loadDetail(), { immediate: true })

async function onSave(): Promise<void> {
  // 先做表单校验：ISBN 格式不合法时不进入保存流程（也不弹改 ISBN 确认框）
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  // 编辑态：ISBN 是图书唯一标识，与详情返回的原始值不一致时二次确认
  if (isEdit.value && form.isbn !== originalIsbn.value) {
    try {
      await ElMessageBox.confirm(
        `检测到 ISBN 已由「${originalIsbn.value}」改为「${form.isbn}」，是否确认更改 ISBN？`,
        '修改 ISBN 确认',
        { confirmButtonText: '更改 ISBN', cancelButtonText: '保留原 ISBN', type: 'warning' }
      )
    } catch {
      // 点「保留原 ISBN」或关闭弹窗：回滚为原值，本次不提交
      form.isbn = originalIsbn.value
      ElMessage.info('已保留原 ISBN，未提交保存')
      return
    }
  }

  saving.value = true
  try {
    if (isEdit.value) {
      await bookApi.update(id.value, form)
      ElMessage.success('保存成功')
      router.back()
    } else {
      await bookApi.create(form)
      ElMessage.success('新增成功')
      // 新增后回列表页（直接 push 而非 back，避免从外链直达时退出站点）
      router.push('/book/list')
    }
  } catch {
    // 错误由 http 拦截器统一提示
  } finally {
    saving.value = false
  }
}

function onBack(): void {
  router.back()
}
</script>
