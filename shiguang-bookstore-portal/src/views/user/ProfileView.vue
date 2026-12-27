<script setup lang="ts">
// 个人资料：基本信息 + MBTI / 专业 / 阶段 / 阅读目标 四组画像选择器
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { userApi } from '@/api/request/user'
import UserSideNav from '@/components/layout/UserSideNav.vue'
import type { ProfileUpdateDTO } from '@/types'

const userStore = useUserStore()

const nickname = ref('')
const phone = ref('')
const mbti = ref('')
const major = ref('')
const stage = ref('')
const goalTags = ref<string[]>([])
const saving = ref(false)
const loaded = ref(false)

const MBTIS = [
  'INTJ', 'INTP', 'ENTJ', 'ENTP',
  'INFJ', 'INFP', 'ENFJ', 'ENFP',
  'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ',
  'ISTP', 'ISFP', 'ESTP', 'ESFP'
]
const MAJORS = ['文学历史', '哲学社科', '理工计算机', '经济管理', '艺术设计', '医学法学', '教育外语', '其他']
const STAGES = [
  { v: 'FRESHMAN', label: '大一·初见' },
  { v: 'SOPHOMORE', label: '大二·探索' },
  { v: 'JUNIOR', label: '大三·深耕' },
  { v: 'SENIOR', label: '大四·远行' },
  { v: 'POSTGRAD', label: '研究生' },
  { v: 'STAFF', label: '在职读者' }
]
const GOALS = [
  { v: '专业精进', icon: '🎓' },
  { v: '考研升学', icon: '📚' },
  { v: '编程实战', icon: '💻' },
  { v: '文学滋养', icon: '🪶' },
  { v: '历史视野', icon: '🏛' },
  { v: '心理疗愈', icon: '🌿' },
  { v: '商业思维', icon: '📈' },
  { v: '艺术审美', icon: '🎨' },
  { v: '闲时消遣', icon: '🍵' }
]

const completeness = computed(() => {
  let n = 0
  if (nickname.value.trim()) n += 1
  if (phone.value.trim()) n += 1
  if (mbti.value) n += 1
  if (major.value) n += 1
  if (stage.value) n += 1
  if (goalTags.value.length) n += 1
  return Math.round((n / 6) * 100)
})

function toggleGoal(g: string): void {
  const i = goalTags.value.indexOf(g)
  if (i >= 0) goalTags.value.splice(i, 1)
  else if (goalTags.value.length < 3) goalTags.value.push(g)
  else ElMessage.warning('最多选择 3 个阅读目标')
}

async function save(): Promise<void> {
  if (!/^1[3-9]\d{9}$/.test(phone.value)) {
    ElMessage.warning('请填写正确的手机号')
    return
  }
  saving.value = true
  const payload: ProfileUpdateDTO = {
    nickname: nickname.value.trim(),
    phone: phone.value.trim(),
    mbti: mbti.value || undefined,
    major: major.value || undefined,
    stage: stage.value || undefined,
    goalTags: goalTags.value
  }
  try {
    await userApi.updatePortrait(payload)
    if (userStore.profile) {
      userStore.updateProfile({
        ...userStore.profile,
        nickname: payload.nickname ?? userStore.profile.nickname,
        phone: payload.phone ?? userStore.profile.phone,
        mbti: payload.mbti ?? null,
        major: payload.major ?? null,
        stage: payload.stage ?? null,
        goalTags: payload.goalTags ?? []
      })
    }
    ElMessage.success('已保存，将为你生成专属书集 ✦')
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  if (!userStore.profile) {
    try {
      await userStore.fetchProfile()
    } catch {
      // 未登录等情况交由路由守卫处理
    }
  }
  const p = userStore.profile
  if (p) {
    nickname.value = p.nickname || ''
    phone.value = p.phone || ''
    mbti.value = p.mbti || ''
    major.value = p.major || ''
    stage.value = p.stage || ''
    goalTags.value = [...(p.goalTags || [])]
  }
  loaded.value = true
})
</script>

<template>
  <div class="user-page container">
    <UserSideNav />

    <main class="content" v-if="loaded">
      <header class="page-head">
        <h1 class="font-serif">个人资料</h1>
        <p>告诉书斋你是谁，我们会为你摆上更合心意的书</p>
        <div class="progress">
          <div class="bar"><span :style="{ width: `${completeness}%` }"></span></div>
          <em>资料完成度 {{ completeness }}%</em>
        </div>
      </header>

      <section class="panel">
        <h3>基本信息</h3>
        <div class="form-row">
          <label>昵称</label>
          <input v-model="nickname" maxlength="20" placeholder="给自己取一个书卷气的名字" />
        </div>
        <div class="form-row">
          <label>手机号</label>
          <input v-model="phone" maxlength="11" placeholder="用于到书提醒" />
        </div>
      </section>

      <section class="panel">
        <h3>MBTI 人格 <small>帮书童懂你的阅读节奏</small></h3>
        <div class="chip-grid">
          <button
            v-for="m in MBTIS"
            :key="m"
            class="chip"
            :class="{ on: mbti === m }"
            @click="mbti = mbti === m ? '' : m"
          >
            {{ m }}
          </button>
        </div>
      </section>

      <section class="panel">
        <h3>专业方向</h3>
        <div class="chip-grid">
          <button
            v-for="m in MAJORS"
            :key="m"
            class="chip wide"
            :class="{ on: major === m }"
            @click="major = major === m ? '' : m"
          >
            {{ m }}
          </button>
        </div>
      </section>

      <section class="panel">
        <h3>当前阶段</h3>
        <div class="chip-grid">
          <button
            v-for="s in STAGES"
            :key="s.v"
            class="chip wide"
            :class="{ on: stage === s.v }"
            @click="stage = stage === s.v ? '' : s.v"
          >
            {{ s.label }}
          </button>
        </div>
      </section>

      <section class="panel">
        <h3>阅读目标 <small>最多选 3 项</small></h3>
        <div class="chip-grid">
          <button
            v-for="g in GOALS"
            :key="g.v"
            class="chip goal"
            :class="{ on: goalTags.includes(g.v) }"
            @click="toggleGoal(g.v)"
          >
            <span class="gi">{{ g.icon }}</span>{{ g.v }}
          </button>
        </div>
      </section>

      <div class="save-bar">
        <button class="save-btn" :disabled="saving" @click="save">
          {{ saving ? '保存中…' : '保存并生成我的专属书集' }}
        </button>
      </div>
    </main>
  </div>
</template>

<style scoped lang="scss">
.user-page {
  display: grid;
  grid-template-columns: 220px 1fr;
  gap: 20px;
  padding-top: 26px;
  padding-bottom: 44px;
  align-items: start;
}
.page-head {
  margin-bottom: 18px;
  h1 {
    font-size: 26px;
  }
  > p {
    margin: 6px 0 14px;
    font-size: 13px;
    color: var(--c-ink-3);
  }
}
.progress {
  display: flex;
  align-items: center;
  gap: 12px;
  .bar {
    flex: 1;
    max-width: 320px;
    height: 7px;
    border-radius: var(--r-pill);
    background: var(--c-paper-deep);
    overflow: hidden;
    span {
      display: block;
      height: 100%;
      border-radius: var(--r-pill);
      background: linear-gradient(90deg, var(--c-gold), var(--c-brand));
      transition: width 0.5s $ease-out-quint;
    }
  }
  em {
    font-style: normal;
    font-size: 12px;
    color: var(--c-gold-deep);
    font-variant-numeric: tabular-nums;
  }
}
.panel {
  background: var(--c-card);
  border-radius: var(--r-lg);
  box-shadow: var(--sh-card);
  padding: 20px 22px;
  margin-bottom: 16px;
  h3 {
    font-size: 15.5px;
    margin-bottom: 16px;
    small {
      font-size: 11.5px;
      font-weight: 400;
      color: var(--c-ink-3);
      margin-left: 8px;
    }
  }
}
.form-row {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 14px;
  &:last-child {
    margin-bottom: 0;
  }
  label {
    width: 64px;
    flex: none;
    font-size: 13px;
    color: var(--c-ink-2);
  }
  input {
    flex: 1;
    max-width: 340px;
    height: 40px;
    padding: 0 14px;
    border: 1px solid var(--c-line);
    border-radius: var(--r-md);
    background: var(--c-paper);
    font-size: 13.5px;
    outline: none;
    transition: border-color 0.18s;
    &:focus {
      border-color: var(--c-brand);
    }
  }
}
.chip-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
}
.chip {
  min-width: 58px;
  padding: 8px 16px;
  border-radius: var(--r-pill);
  border: 1px solid var(--c-line);
  background: var(--c-card);
  font-size: 13px;
  color: var(--c-ink-2);
  transition: all 0.18s;
  &.wide {
    min-width: 96px;
  }
  &.goal {
    min-width: 104px;
  }
  .gi {
    margin-right: 5px;
  }
  &:hover {
    border-color: var(--c-brand);
    color: var(--c-brand);
    transform: translateY(-2px);
  }
  &.on {
    border-color: transparent;
    background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
    color: #fff;
    font-weight: 600;
    box-shadow: 0 6px 14px rgba(176, 74, 54, 0.26);
  }
}
.save-bar {
  text-align: right;
  margin-top: 20px;
}
.save-btn {
  padding: 12px 38px;
  border-radius: var(--r-pill);
  background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
  color: #fff;
  font-size: 14.5px;
  font-weight: 600;
  box-shadow: 0 10px 22px rgba(176, 74, 54, 0.3);
  transition: all 0.2s;
  &:hover:not(:disabled) {
    transform: translateY(-2px);
  }
  &:disabled {
    opacity: 0.6;
  }
}
@media (max-width: $bp-pad) {
  .user-page {
    grid-template-columns: 1fr;
  }
}
</style>
