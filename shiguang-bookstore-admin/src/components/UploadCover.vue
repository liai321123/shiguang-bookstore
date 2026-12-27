<template>
  <el-upload
    class="upload-cover"
    :show-file-list="false"
    :http-request="doUpload"
    accept="image/jpeg,image/png,image/webp"
  >
    <div class="upload-cover__box" :class="{ 'is-uploading': uploading }">
      <img
        v-if="previewUrl"
        :src="previewUrl"
        class="upload-cover__img"
        alt="封面"
        @error="onImgError"
      />
      <div v-else class="upload-cover__plus">+ 点击上传</div>
    </div>
    <template #tip>
      <div class="upload-cover__tip">jpg / png / webp，≤ 5MB，按条目 id 命名落盘；新增图书请先保存后再上传</div>
    </template>
  </el-upload>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import type { UploadRequestOptions } from 'element-plus'
import { bookApi } from '@/api/request/book'

const props = defineProps<{ modelValue?: string; id?: string }>()
const emit = defineEmits<{ (e: 'update:modelValue', val: string): void }>()

const uploading = ref(false)
/** 缓存破坏时间戳：仅用于预览展示层，绝不写入 cover */
const stamp = ref('')

/**
 * 预览地址：同一本书重复上传时后端路径完全相同（/covers/{id}.{ext}），
 * v-model 字符串不变 → Vue 不更新 src → 浏览器直接用内存缓存旧图，用户以为"没换成功"。
 * 这里每次上传成功后换新时间戳强制 img 重新加载；入库的 cover 始终是纯路径。
 */
const previewUrl = computed(() => {
  if (!props.modelValue) return ''
  const base = props.modelValue.split('?')[0]
  return stamp.value ? `${base}?t=${stamp.value}` : base
})

/**
 * 真实上传：图片字节流 + 条目 id 走 POST /api/admin/books/img/import。
 * 后端按 {id}.{ext} 落盘后返回 /covers/{id}.{ext}，写回 v-model（表单 cover 字段），
 * 保存图书时随表单一起入库——替代了 M1 的 blob: 预览地址（刷新即死链）。
 */
async function doUpload(options: UploadRequestOptions): Promise<void> {
  if (!props.id || !props.id.trim()) {
    ElMessage.warning('新增图书请先保存生成条目，再进入编辑页上传封面')
    return
  }
  uploading.value = true
  try {
    const path = await bookApi.uploadCover(options.file, props.id.trim())
    stamp.value = Date.now().toString()
    emit('update:modelValue', path)
    ElMessage.success('封面上传成功')
  } catch {
    // 失败原因由 http 拦截器统一 toast，这里不重复提示
  } finally {
    uploading.value = false
  }
}

/**
 * 图片加载失败时回落到内置占位图 /covers/default.jpg（classpath 兜底，必存在）。
 * 判断 src 防止占位图自身加载失败时无限循环触发 error。
 */
function onImgError(e: Event): void {
  const img = e.target as HTMLImageElement
  if (!img.src.includes('default.jpg')) {
    img.src = '/covers/default.jpg'
  }
}
</script>

<style scoped lang="scss">
.upload-cover {
  &__box {
    transition: opacity 0.2s;
    &.is-uploading {
      opacity: 0.5;
    }
  }
  &__img {
    width: 120px;
    height: 160px;
    object-fit: cover;
    border-radius: 4px;
  }
  &__plus {
    width: 120px;
    height: 160px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px dashed $admin-border-color;
    border-radius: 4px;
    font-size: 14px;
    color: #909399;
    cursor: pointer;
  }
  &__tip {
    font-size: 12px;
    color: #909399;
    margin-top: 4px;
  }
}
</style>
