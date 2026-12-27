<script setup lang="ts">
// 纵向公告轮播（A12）：4s 间隔上翻，点击可跳 linkUrl
import { ref, onMounted, onBeforeUnmount, computed } from 'vue'
import { useRouter } from 'vue-router'
import type { NoticeVO } from '@/types'

const props = defineProps<{ notices: NoticeVO[] }>()
const router = useRouter()
const idx = ref(0)
let timer: number | null = null

const current = computed(() => props.notices[idx.value] || null)

onMounted(() => {
  if (props.notices.length > 1) {
    timer = window.setInterval(() => {
      idx.value = (idx.value + 1) % props.notices.length
    }, 4000)
  }
})
onBeforeUnmount(() => {
  if (timer !== null) window.clearInterval(timer)
})

function go(): void {
  if (current.value?.linkUrl) router.push(current.value.linkUrl)
}
</script>

<template>
  <div class="marquee-notice" :class="{ clickable: !!current?.linkUrl }" @click="go">
    <span class="label">公告</span>
    <div class="viewport">
      <transition-group name="roll" tag="div">
        <span :key="idx" class="item">{{ current?.title }}</span>
      </transition-group>
    </div>
  </div>
</template>

<style scoped lang="scss">
.marquee-notice {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  height: 100%;
  flex: 1;
}
.clickable .item {
  cursor: pointer;
}
.label {
  flex: none;
  font-size: 11px;
  color: var(--c-ink);
  background: linear-gradient(135deg, #e8d5a8, var(--c-gold));
  border-radius: 3px;
  padding: 1px 7px;
  font-weight: 600;
  letter-spacing: 0.1em;
}
.viewport {
  position: relative;
  flex: 1;
  min-width: 0;
  height: 18px;
  overflow: hidden;
}
.item {
  display: block;
  font-size: 12px;
  color: #d9cbb0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 18px;
}
.roll-leave-active {
  transition: all 0.5s $ease-out-quint;
}
.roll-enter-active {
  transition: all 0.5s $ease-out-quint 0.06s;
}
.roll-enter-from {
  transform: translateY(110%);
  opacity: 0;
}
.roll-leave-to {
  transform: translateY(-110%);
  opacity: 0;
}
</style>
