<script setup lang="ts">
// 注册页：左右分屏（视觉在右）+ 校验抖动
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const form = reactive({
  username: '',
  password: '',
  confirm: '',
  nickname: '',
  phone: ''
})
const errors = reactive({
  username: '',
  password: '',
  confirm: '',
  nickname: '',
  phone: ''
})
const loading = ref(false)
const shake = ref(false)

function triggerShake(): void {
  shake.value = false
  requestAnimationFrame(() => {
    shake.value = true
    window.setTimeout(() => (shake.value = false), 500)
  })
}

function validate(): boolean {
  errors.username = ''
  errors.password = ''
  errors.confirm = ''
  errors.phone = ''
  if (!form.username.trim()) errors.username = '请输入用户名'
  else if (!/^[a-zA-Z0-9_]{3,20}$/.test(form.username.trim()))
    errors.username = '用户名需为 3-20 位字母、数字或下划线'
  if (!form.password) errors.password = '请输入密码'
  else if (form.password.length < 6) errors.password = '密码至少 6 位'
  if (!form.confirm) errors.confirm = '请再次输入密码'
  else if (form.confirm !== form.password) errors.confirm = '两次密码不一致'
  if (form.phone && !/^1[3-9]\d{9}$/.test(form.phone.trim()))
    errors.phone = '手机号格式不正确'
  const ok = !errors.username && !errors.password && !errors.confirm && !errors.phone
  if (!ok) triggerShake()
  return ok
}

async function onSubmit(): Promise<void> {
  if (!validate()) return
  loading.value = true
  try {
    await userStore.register({
      username: form.username.trim(),
      password: form.password,
      nickname: form.nickname.trim() || undefined,
      phone: form.phone.trim() || undefined
    })
    ElMessage.success('注册成功，请登录')
    const redirectRaw = route.query.redirect as string | undefined
    router.replace({
      path: '/auth/login',
      query: redirectRaw ? { redirect: redirectRaw } : undefined
    })
  } catch {
    triggerShake()
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <!-- 表单侧 -->
    <div class="form-side order-r">
      <div class="form-card" :class="{ shake }">
        <h2 class="f-title font-serif">办张借书证</h2>
        <p class="f-sub">注册即可享受借阅、预约、书单与 AI 荐书服务</p>

        <form @submit.prevent="onSubmit" novalidate>
          <label class="field">
            <span class="f-label">用户名 *</span>
            <input v-model="form.username" class="f-input" :class="{ err: errors.username }" placeholder="3-20 位字母、数字或下划线" />
            <span v-if="errors.username" class="f-err">{{ errors.username }}</span>
          </label>
          <label class="field">
            <span class="f-label">密码 *</span>
            <input v-model="form.password" type="password" class="f-input" :class="{ err: errors.password }" placeholder="至少 6 位" />
            <span v-if="errors.password" class="f-err">{{ errors.password }}</span>
          </label>
          <label class="field">
            <span class="f-label">确认密码 *</span>
            <input v-model="form.confirm" type="password" class="f-input" :class="{ err: errors.confirm }" placeholder="再输一遍密码" />
            <span v-if="errors.confirm" class="f-err">{{ errors.confirm }}</span>
          </label>
          <label class="field">
            <span class="f-label">昵称（选填）</span>
            <input v-model="form.nickname" class="f-input" placeholder="书童该怎么称呼你？" />
          </label>
          <label class="field">
            <span class="f-label">手机号（选填）</span>
            <input v-model="form.phone" class="f-input" :class="{ err: errors.phone }" placeholder="用于预约到馆通知" />
            <span v-if="errors.phone" class="f-err">{{ errors.phone }}</span>
          </label>

          <button class="f-submit" type="submit" :disabled="loading">
            <span v-if="loading" class="mini-spin"></span>
            {{ loading ? '正在办理…' : '注 册' }}
          </button>
        </form>

        <p class="switch-line">
          已经有账号？
          <router-link to="/auth/login" class="link">直接登录</router-link>
        </p>
      </div>
    </div>

    <!-- 视觉侧 -->
    <div class="visual-side order-l">
      <div class="vs-inner">
        <router-link to="/" class="vs-logo">
          <span class="seal">书</span>
          <strong class="font-serif">时光书店</strong>
        </router-link>
        <div class="vs-copy">
          <h1 class="font-serif">
            办一张证，<br />换三千个世界。
          </h1>
          <div class="benefits">
            <div class="benefit"><span class="b-ico">📖</span><div><strong>每人可借 5 本</strong><p>单次 30 天，可续借一次</p></div></div>
            <div class="benefit"><span class="b-ico">✦</span><div><strong>AI 书童荐书</strong><p>按你的口味，越聊越懂你</p></div></div>
            <div class="benefit"><span class="b-ico">📜</span><div><strong>书单与书集</strong><p>把想读的书，一本本收起来</p></div></div>
          </div>
        </div>
        <div class="bookshelf-deco">
          <span v-for="i in 14" :key="i" class="spine" :style="{ '--h': 120 + ((i * 53) % 70) + 'px', '--i': i }"></span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.auth-page {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 0.95fr 1.05fr;
}
.visual-side {
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(circle at 22% 12%, rgba(194, 160, 97, 0.28), transparent 45%),
    linear-gradient(205deg, #5a2a1d 0%, #7c3524 45%, #3a2620 100%);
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
.vs-copy h1,
.vs-copy h1 {
  font-size: 40px;
  line-height: 1.5;
  letter-spacing: 0.06em;
  animation: sg-fade-up 0.7s $ease-out-quint both;
}
.benefits {
  margin-top: 36px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.benefit {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  animation: sg-fade-up 0.6s both;
  .b-ico {
    width: 42px;
    height: 42px;
    flex: none;
    border-radius: 12px;
    background: rgba(243, 230, 208, 0.08);
    border: 1px solid rgba(243, 230, 208, 0.18);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 19px;
  }
  strong {
    font-size: 15px;
    color: #f1e6d2;
  }
  p {
    margin-top: 3px;
    font-size: 12.5px;
    color: #c9b68e;
  }
}
.benefit:nth-child(1) { animation-delay: 0.1s; }
.benefit:nth-child(2) { animation-delay: 0.18s; }
.benefit:nth-child(3) { animation-delay: 0.26s; }

.bookshelf-deco {
  display: flex;
  align-items: flex-end;
  gap: 5px;
  height: 120px;
  margin-top: 30px;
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
    hsl(calc(var(--i, 0) * 47), 32%, 42%);
  animation: sg-fade-up 0.6s both;
  animation-delay: calc(var(--i, 0) * 40ms);
  animation-fill-mode: backwards;
}

.form-side {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  background:
    radial-gradient(circle at 80% 10%, rgba(194, 160, 97, 0.1), transparent 50%),
    var(--c-paper);
}
.form-card {
  width: 400px;
  max-width: 100%;
  background: var(--c-card);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-pop);
  padding: 34px 34px 24px;
  &.shake {
    animation: sg-shake-x 0.45s $ease-out-quint;
  }
}
.f-title {
  font-size: 27px;
}
.f-sub {
  margin: 8px 0 22px;
  font-size: 13px;
  color: var(--c-ink-3);
}
.field {
  display: block;
  margin-bottom: 15px;
}
.f-label {
  display: block;
  font-size: 13px;
  color: var(--c-ink-2);
  margin-bottom: 6px;
}
.f-input {
  width: 100%;
  height: 42px;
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
  }
}
.f-err {
  display: block;
  margin-top: 5px;
  font-size: 12px;
  color: var(--c-danger);
}
.f-submit {
  width: 100%;
  height: 46px;
  margin-top: 6px;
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
  margin-top: 18px;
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

@media (max-width: $bp-pad) {
  .auth-page {
    grid-template-columns: 1fr;
  }
  .visual-side {
    display: none;
  }
  .order-r {
    order: 1;
  }
}
</style>
