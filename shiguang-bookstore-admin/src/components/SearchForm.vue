<template>
  <el-form :inline="true" class="search-form" @submit.prevent="onSubmit">
    <el-form-item v-for="f in fields" :key="f.prop" :label="f.label">
      <el-input
        v-model="query[f.prop]"
        :placeholder="f.placeholder || `请输入${f.label}`"
        clearable
        @keyup.enter="onSubmit"
      />
    </el-form-item>
    <el-form-item>
      <el-button type="primary" @click="onSubmit">查询</el-button>
      <el-button @click="onReset">重置</el-button>
    </el-form-item>
  </el-form>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

interface SearchField {
  prop: string
  label: string
  placeholder?: string
}

const props = defineProps<{
  fields: SearchField[]
  modelValue?: Record<string, unknown>
}>()
const emit = defineEmits<{
  (e: 'submit', query: Record<string, unknown>): void
  (e: 'reset'): void
}>()

// 内部维护查询条件，供 el-input 双向绑定
const query = ref<Record<string, unknown>>(props.modelValue ? { ...props.modelValue } : {})

watch(
  () => props.modelValue,
  (val) => {
    if (val) query.value = { ...val }
  }
)

function onSubmit(): void {
  emit('submit', { ...query.value })
}

function onReset(): void {
  query.value = {}
  emit('reset')
}
</script>

<style scoped lang="scss">
.search-form {
  margin-bottom: 16px;
}
</style>
