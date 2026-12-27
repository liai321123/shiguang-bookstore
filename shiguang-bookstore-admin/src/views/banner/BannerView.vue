<template>
  <div>
    <el-card>
      <el-result icon="info" title="运营位管理" sub-title="功能即将上线（M2 阶段）">
        <template #extra>
          <el-button @click="onBack">返回工作台</el-button>
        </template>
      </el-result>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

function onBack(): void {
  router.push('/dashboard')
}
</script>
