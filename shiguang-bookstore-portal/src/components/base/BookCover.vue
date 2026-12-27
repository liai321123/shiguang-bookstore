<script setup lang="ts">
// 书封：3:4 比例、书脊高光、hover sheen、加载失败回落 default.jpg、懒加载
import { ref, computed } from 'vue'

const props = withDefaults(
  defineProps<{
    src?: string | null
    title?: string
    alt?: string
    lazy?: boolean
    fallbackText?: string
  }>(),
  { lazy: true }
)

const failed = ref(false)
const imgSrc = computed(() =>
  failed.value || !props.src ? '/covers/default.jpg' : props.src
)

function onError(): void {
  if (!failed.value) failed.value = true
}
</script>

<template>
  <div class="book-cover" :title="alt || title">
    <img
      :src="imgSrc"
      :alt="alt || title || '书封'"
      :loading="lazy ? 'lazy' : 'eager'"
      @error="onError"
    />
    <!-- 书脊高光 -->
    <span class="spine" aria-hidden="true"></span>
    <!-- hover 流光 -->
    <span class="sheen" aria-hidden="true"></span>
  </div>
</template>

<style scoped lang="scss">
.book-cover {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 3 / 4;
  border-radius: 4px 8px 8px 4px;
  overflow: hidden;
  background: linear-gradient(135deg, #e8dcc6, #d8c8aa);
  box-shadow: var(--sh-book);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.42s $ease-out-quint;
  }

  .spine {
    position: absolute;
    inset: 0 auto 0 0;
    width: 8%;
    background: linear-gradient(
      90deg,
      rgba(0, 0, 0, 0.22),
      rgba(255, 255, 255, 0.12) 45%,
      rgba(255, 255, 255, 0)
    );
    pointer-events: none;
  }

  .sheen {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 40%;
    left: 0;
    background: linear-gradient(
      100deg,
      rgba(255, 255, 255, 0) 20%,
      rgba(255, 255, 255, 0.35) 50%,
      rgba(255, 255, 255, 0) 80%
    );
    transform: translateX(-130%) skewX(-18deg);
    pointer-events: none;
  }
}

.book-cover:hover {
  img {
    transform: scale(1.05);
  }
  .sheen {
    animation: sg-sheen 0.85s $ease-out-quint;
  }
}
</style>
