<template>
  <div>
    <el-card>
      <template #header>读者详情</template>
      <el-descriptions :column="2" border>
        <el-descriptions-item label="用户名">{{ reader?.username || '—' }}</el-descriptions-item>
        <el-descriptions-item label="昵称">{{ reader?.nickname || '—' }}</el-descriptions-item>
        <el-descriptions-item label="手机号">{{ reader?.phone || '—' }}</el-descriptions-item>
        <el-descriptions-item label="角色">{{ reader?.role || '—' }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <StatusTag v-if="reader?.status" :status="reader.status" />
          <span v-else>—</span>
        </el-descriptions-item>
        <el-descriptions-item label="MBTI">{{ reader?.mbti || '—' }}</el-descriptions-item>
        <el-descriptions-item label="专业">{{ reader?.major || '—' }}</el-descriptions-item>
        <el-descriptions-item label="阶段">{{ reader?.stage || '—' }}</el-descriptions-item>
      </el-descriptions>
      <div style="margin-top: 16px">
        <el-button @click="onBack">返回</el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import StatusTag from '@/components/StatusTag.vue'
import { readerApi } from '@/api/request/reader'
import type { UserVO } from '@/types'

const route = useRoute()
const router = useRouter()
const reader = ref<UserVO | null>(null)

async function load(): Promise<void> {
  const id = route.params.id as string
  if (!id) return
  try {
    reader.value = await readerApi.detail(id)
  } catch {
    // 错误由拦截器提示
  }
}

function onBack(): void {
  router.back()
}

onMounted(load)
</script>
