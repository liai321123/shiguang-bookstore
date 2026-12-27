<script setup lang="ts">
// 登录页：左右分屏书房视觉 + 校验抖动 + 演示账号一键填充 + ADMIN 后台入口提示
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { useCartStore } from '@/stores/cart'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const cartStore = useCartStore()

const form = reactive({ username: '', password: '' })
const errors = reactive({ username: '', password: '' })
const loading = ref(false)
const shake = ref(false)

function validate(): boolean {
  errors.username = form.username.trim() ? '' : '请输入用户名'
  errors.password = form.password ? '' : '请输入密码'
  const ok = !errors.username && !errors.password
  if (!ok) {
    shake.value = false
    requestAnimationFrame(() => {
      shake.value = true
      window.setTimeout(() => (shake.value = false), 500)
    })
  }
  return ok
}

async function onSubmit(): Promise<void> {
  if (!validate()) return
  loading.value = true
  try {
    const user = await userStore.login(form.username.trim(), form.password)
    document.dispatchEvent(new Event('sg:auth-changed'))
    ElMessage.success(`欢迎回来，${user.nickname || user.username}`)
    cartStore.fetchCart().catch(() => undefined)

    if (user.role === 'ADMIN') {
      try {
        await ElMessageBox.confirm('检测到管理员账号，是否前往管理后台？', '管理员登录', {
          confirmButtonText: '前往管理后台',
          cancelButtonText: '留在读者门户',
          type: 'success'
        })
        window.open('http://localhost:5174', '_blank')
      } catch {
        /* 用户选择留在门户 */
      }
    }

    const redirectRaw = route.query.redirect as string | undefined
    const redirect = redirectRaw ? decodeURIComponent(redirectRaw) : '/'
    router.replace(redirect)
  } catch {
    shake.value = false
    requestAnimationFrame(() => {
      shake.value = true
      window.setTimeout(() => (shake.value = false), 500)
    })
  } finally {
    loading.value = false
  }
}

function fillDemo(username: string): void {
  form.username = username
  form.password = username === 'admin' ? 'admin123' : 'reader123'
  errors.username = ''
  errors.password = ''
}
</script>

<template>
  <div class="auth-page">
    <!-- 左侧书房视觉 -->
    <div class="visual-side">
      <div class="vs-inner">
        <router-link to="/" class="vs-logo">
          <span class="seal">书</span>
          <strong class="font-serif">时光书店</strong>
        </router-link>
        <div class="vs-copy">
          <h1 class="font-serif">
            门朝读者常开，<br />架上岁月生光。
          </h1>
          <p>可借、可买、可以慢慢聊书 —— 在这里，找下一本值得你反复读的好书。</p>
          <div class="vs-quote">
            <span class="q-mark">“</span>
            一本新书像一位客人，应郑重地接待；一本旧书像一位老友，应欢喜地重逢。
          </div>
        </div>
        <div class="bookshelf-deco">
          <span v-for="i in 14" :key="i" class="spine" :style="{ '--h': 120 + ((i * 37) % 60) + 'px' }"></span>
        </div>
      </div>
    </div>

    <!-- 右侧表单 -->
    <div class="form-side">
      <div class="form-card" :class="{ shake }">
        <h2 class="f-title font-serif">欢迎回来</h2>
        <p class="f-sub">登录后即可借阅、购书、与 AI 书童聊书</p>

        <form @submit.prevent="onSubmit" novalidate>
          <label class="field">
            <span class="f-label">用户名</span>
            <input v-model="form.username" class="f-input" :class="{ err: errors.username }" placeholder="请输入用户名" autocomplete="username" />
            <span v-if="errors.username" class="f-err">{{ errors.username }}</span>
          </label>
          <label class="field">
            <span class="f-label">密码</span>
            <input
              v-model="form.password"
              type="password"
              class="f-input"
              :class="{ err: errors.password }"
              placeholder="请输入密码"
              autocomplete="current-password"
            />
            <span v-if="errors.password" class="f-err">{{ errors.password }}</span>
          </label>

          <button class="f-submit" type="submit" :disabled="loading">
            <span v-if="loading" class="mini-spin"></span>
            {{ loading ? '正在开门…' : '登 录' }}
          </button>
        </form>

        <p class="switch-line">
          还没有账号？
          <router-link to="/auth/register" class="link">立即注册</router-link>
        </p>

        <div class="demo-box">
          <p class="demo-title">演示账号（点击自动填充）</p>
          <button class="demo-chip" @click="fillDemo('reader')">
            读者 reader / reader123
          </button>
          <button class="demo-chip dark" @click="fillDemo('admin')">
            管理员 admin / admin123
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.auth-page {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
}

/* 视觉侧 */
.visual-side {
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(circle at 78% 12%, rgba(194, 160, 97, 0.28), transparent 45%),
    linear-gradient(155deg, #5a2a1d 0%, #7c3524 45%, #3a2620 100%);
  color: #f3e6d2;
}
.vs-inner {
  position: relative;
  z-index: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 42px 56px;
}
.vs-logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  width: fit-content;
  color: #f6ead2;
  .seal {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    background: linear-gradient(135deg, #c2513a, #7d2e20);
    font-family: var(--font-serif);
    font-size: 23px;
    display: flex;
    align-items: center;
    justify-content: center;
    transform: rotate(-3deg);
  }
  strong {
    font-size: 21px;
    letter-spacing: 0.08em;
  }
}
.vs-copy {
  margin: auto 0;
}
.vs-copy h1 {
  font-size: 40px;
  line-height: 1.5;
  letter-spacing: 0.06em;
  animation: sg-fade-up 0.7s $ease-out-quint both;
}
.vs-copy > p {
  margin-top: 20px;
  font-size: 15px;
  line-height: 1.9;
  color: #d8c3a0;
  max-width: 380px;
  animation: sg-fade-up 0.7s 0.12s $ease-out-quint both;
}
.vs-quote {
  position: relative;
  margin-top: 36px;
  padding-left: 34px;
  max-width: 360px;
  font-family: var(--font-serif);
  font-size: 15px;
  line-height: 1.9;
  color: #e7d3a4;
  animation: sg-fade-up 0.7s 0.24s both;
  .q-mark {
    position: absolute;
    left: 0;
    top: -14px;
    font-size: 42px;
    color: var(--c-gold);
  }
}
.bookshelf-deco {
  display: flex;
  align-items: flex-end;
  gap: 5px;
  height: 130px;
  margin-top: 40px;
  border-bottom: 8px solid rgba(243, 217, 163, 0.25);
  opacity: 0.8;
}
.spine {
  flex: 1;
  min-width: 14px;
  max-width: 34px;
  height: var(--h, 140px);
  border-radius: 3px 3px 0 0;
  background:
    linear-gradient(90deg, rgba(0, 0, 0, 0.25), transparent 30%, rgba(255, 255, 255, 0.12) 60%, rgba(0, 0, 0, 0.2)),
    hsl(calc(var(--i, 0) * 31), 32%, 42%);
  animation: sg-fade-up 0.6s both;
  animation-delay: calc(var(--i, 0) * 40ms);
  animation-fill-mode: backwards;
}

/* 表单侧 */
.form-side {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  background:
    radial-gradient(circle at 20% 90%, rgba(194, 160, 97, 0.1), transparent 50%),
    var(--c-paper);
}
.form-card {
  width: 380px;
  max-width: 100%;
  background: var(--c-card);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-pop);
  padding: 38px 36px 28px;
  &.shake {
    animation: sg-shake-x 0.45s $ease-out-quint;
  }
}
.f-title {
  font-size: 27px;
  color: var(--c-ink);
}
.f-sub {
  margin: 8px 0 26px;
  font-size: 13px;
  color: var(--c-ink-3);
}
.field {
  display: block;
  margin-bottom: 18px;
}
.f-label {
  display: block;
  font-size: 13px;
  color: var(--c-ink-2);
  margin-bottom: 7px;
}
.f-input {
  width: 100%;
  height: 44px;
  padding: 0 14px;
  border-radius: var(--r-md);
  border: 1.5px solid var(--c-line);
  background: var(--c-paper);
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
  &:focus {
    border-color: var(--c-brand);
    box-shadow: 0 0 0 4px rgba(176, 74, 54, 0.08);
  }
  &.err {
    border-color: var(--c-danger);
    animation: sg-shake-x 0.4s;
  }
}
.f-err {
  display: block;
  margin-top: 6px;
  font-size: 12px;
  color: var(--c-danger);
}
.f-submit {
  width: 100%;
  height: 46px;
  margin-top: 4px;
  border-radius: var(--r-md);
  background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.2em;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  box-shadow: 0 10px 22px rgba(176, 74, 54, 0.28);
  transition: filter 0.18s, transform 0.18s;
  &:hover:not(:disabled) {
    filter: brightness(1.07);
    transform: translateY(-2px);
  }
  &:disabled {
    opacity: 0.75;
  }
}
.mini-spin {
  width: 15px;
  height: 15px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: sg-spin 0.8s linear infinite;
}
.switch-line {
  margin-top: 20px;
  text-align: center;
  font-size: 13px;
  color: var(--c-ink-3);
  .link {
    color: var(--c-brand);
    font-weight: 500;
    &:hover {
      text-decoration: underline;
    }
  }
}
.demo-box {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px dashed var(--c-line);
}
.demo-title {
  font-size: 12px;
  color: var(--c-ink-3);
  margin-bottom: 10px;
  text-align: center;
}
.demo-chip {
  display: block;
  width: 100%;
  height: 36px;
  margin-bottom: 8px;
  border-radius: var(--r-pill);
  border: 1px dashed var(--c-gold);
  background: var(--c-gold-soft);
  color: var(--c-gold-deep);
  font-size: 12.5px;
  transition: all 0.2s;
  &:hover {
    background: rgba(194, 160, 97, 0.18);
  }
  &.dark {
    border-color: var(--c-ink-3);
    background: transparent;
    color: var(--c-ink-3);
  }
}

@media (max-width: $bp-pad) {
  .auth-page {
    grid-template-columns: 1fr;
  }
  .visual-side {
    display: none;
  }
}
</style>
