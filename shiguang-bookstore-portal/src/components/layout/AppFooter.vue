<script setup lang="ts">
// 深色富页脚：数据条（count-up 触发）+ 4 列导航 + 版权备案
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useCountUp } from '@/composables/useCountUp'

const statsRef = ref<HTMLElement | null>()
const started = ref(false)
const bookCount = ref(48)
const memberCount = ref(12600)
const borrowCount = ref(38900)
const yearCount = ref(8)

const c1 = useCountUp(bookCount, { immediate: false })
const c2 = useCountUp(memberCount, { immediate: false })
const c3 = useCountUp(borrowCount, { immediate: false })
const c4 = useCountUp(yearCount, { immediate: false })

let io: IntersectionObserver | null = null
onMounted(() => {
  io = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting && !started.value) {
        started.value = true
        c1.start()
        c2.start()
        c3.start()
        c4.start()
      }
    },
    { threshold: 0.3 }
  )
  if (statsRef.value) io.observe(statsRef.value)
})
onBeforeUnmount(() => io?.disconnect())

const groups = [
  {
    title: '淘书寻书',
    links: [
      { label: '新书上架', to: '/search?sort=new' },
      { label: '本周热榜', to: '/search?sort=sales' },
      { label: '智能书集', to: '/#booksets' },
      { label: 'AI 智能荐书', to: '/ai/chat' },
      { label: '我的书单', to: '/user/booklists' }
    ]
  },
  {
    title: '借阅服务',
    links: [
      { label: '借阅规则', to: '/user/borrows' },
      { label: '我的借阅', to: '/user/borrows' },
      { label: '预约到馆', to: '/user/borrows' },
      { label: '续借与还书', to: '/user/borrows' },
      { label: '逾期与罚款', to: '/user/borrows' }
    ]
  },
  {
    title: '帮助中心',
    links: [
      { label: '常见问题', to: '/' },
      { label: '联系客服', to: '/' },
      { label: '意见反馈', to: '/' },
      { label: '读者须知', to: '/' },
      { label: '门店信息', to: '/' }
    ]
  }
]
</script>

<template>
  <footer class="app-footer">
    <!-- 数据条 -->
    <div ref="statsRef" class="stats-band">
      <div class="container stats-inner">
        <div class="stat">
          <strong class="font-serif">{{ c1.display.value }}<em>+</em></strong>
          <span>精选在架好书</span>
        </div>
        <div class="stat">
          <strong class="font-serif">{{ c2.display.value }}<em>+</em></strong>
          <span>注册读者</span>
        </div>
        <div class="stat">
          <strong class="font-serif">{{ c3.display.value }}<em>+</em></strong>
          <span>累计借阅次数</span>
        </div>
        <div class="stat">
          <strong class="font-serif">{{ c4.display.value }}<em>年</em></strong>
          <span>温暖陪伴时光</span>
        </div>
      </div>
    </div>

    <!-- 链接区 -->
    <div class="main-foot">
      <div class="container foot-grid">
        <div class="brand-col">
          <div class="f-logo">
            <span class="seal">书</span>
            <strong class="font-serif">时光书店</strong>
          </div>
          <p class="slogan">一间可以借、可以买、可以慢慢聊书的书房。</p>
          <p class="addr">
            地址：市中区时光里文创园 3 号楼<br />
            营业时间：9:00 – 21:00（全年无休）
          </p>
          <div class="qr-row">
            <span class="qr"><i class="qr-dot"></i>读者小程序</span>
            <span class="qr"><i class="qr-dot"></i>公众号</span>
          </div>
        </div>

        <div v-for="g in groups" :key="g.title" class="link-col">
          <h4>{{ g.title }}</h4>
          <router-link v-for="l in g.links" :key="l.label" :to="l.to">{{ l.label }}</router-link>
        </div>

        <div class="contact-col">
          <h4>联系书童</h4>
          <p class="tel font-serif">400-820-1024</p>
          <p class="tel-sub">9:00–21:00</p>
          <button class="ai-entry" @click="$router.push('/ai/chat')">
            ✦ 找 AI 书童聊聊
          </button>
        </div>
      </div>
    </div>

    <!-- 版权条 -->
    <div class="copyright">
      <div class="container cp-inner">
        <span>© 2025 时光书店 SHIGUANG BOOKSTORE</span>
        <span class="beian">
          京ICP备 2025012345 号-1 · 京公网安备 11010802012345 号
        </span>
        <span class="f-links">
          <a href="javascript:void(0)">隐私政策</a>
          <a href="javascript:void(0)">服务条款</a>
        </span>
      </div>
    </div>
  </footer>
</template>

<style scoped lang="scss">
.app-footer {
  margin-top: 64px;
}

.stats-band {
  background: linear-gradient(120deg, #6e2d20, var(--c-brand-deep) 55%, #94402e);
  position: relative;
  overflow: hidden;
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at 80% -30%, rgba(194, 160, 97, 0.35), transparent 55%);
    pointer-events: none;
  }
}
.stats-inner {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding-top: 34px;
  padding-bottom: 34px;
}
.stat {
  position: relative;
  text-align: center;
  color: #f4e8d4;
  strong {
    display: block;
    font-size: 38px;
    color: #f3d9a3;
    text-shadow: 0 2px 10px rgba(0, 0, 0, 0.25);
    em {
      font-style: normal;
      font-size: 16px;
      margin-left: 2px;
    }
  }
  span {
    font-size: 13px;
    letter-spacing: 0.12em;
    color: #d8c6a4;
  }
  & + &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    height: 40px;
    width: 1px;
    background: rgba(243, 217, 163, 0.25);
  }
}

.main-foot {
  background: #231d18;
}
.foot-grid {
  display: grid;
  grid-template-columns: 1.6fr 1fr 1fr 1fr 1.2fr;
  gap: 36px;
  padding-top: 48px;
  padding-bottom: 44px;
}
.f-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  strong {
    color: #efe4cf;
    font-size: 21px;
    letter-spacing: 0.08em;
  }
}
.seal {
  width: 38px;
  height: 38px;
  border-radius: 9px;
  background: linear-gradient(135deg, var(--c-brand), #7d2e20);
  color: #f6ead2;
  font-family: var(--font-serif);
  font-size: 21px;
  display: flex;
  align-items: center;
  justify-content: center;
  transform: rotate(-3deg);
}
.slogan {
  margin-top: 16px;
  color: #b7a88d;
  font-size: 13px;
  line-height: 1.8;
}
.addr {
  margin-top: 10px;
  color: #8f826c;
  font-size: 12px;
  line-height: 1.9;
}
.qr-row {
  display: flex;
  gap: 12px;
  margin-top: 16px;
}
.qr {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: #b7a88d;
  padding: 6px 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: var(--r-sm);
}
.qr-dot {
  width: 26px;
  height: 26px;
  border-radius: 5px;
  background:
    linear-gradient(45deg, #c9b894 25%, transparent 25%, transparent 75%, #c9b894 75%),
    linear-gradient(45deg, #c9b894 25%, transparent 25%, transparent 75%, #c9b894 75%),
    #efe4cf;
  background-size: 9px 9px;
  background-position: 0 0, 4.5px 4.5px;
}
.link-col,
.contact-col {
  h4 {
    color: #e7dbc2;
    font-size: 14px;
    margin-bottom: 16px;
    letter-spacing: 0.08em;
    position: relative;
    padding-left: 10px;
    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 3px;
      bottom: 3px;
      width: 3px;
      border-radius: 2px;
      background: var(--c-gold);
    }
  }
  a {
    display: block;
    color: #9c8e76;
    font-size: 13px;
    padding: 6px 0;
    transition: color 0.18s, padding-left 0.18s;
    &:hover {
      color: #e7d3a4;
      padding-left: 5px;
    }
  }
}
.tel {
  color: var(--c-gold);
  font-size: 26px;
  letter-spacing: 0.04em;
}
.tel-sub {
  color: #8f826c;
  font-size: 12px;
  margin: 2px 0 16px;
}
.ai-entry {
  width: 100%;
  height: 40px;
  border-radius: var(--r-pill);
  border: 1px solid rgba(194, 160, 97, 0.5);
  color: #e7d3a4;
  font-size: 13px;
  background: rgba(194, 160, 97, 0.08);
  transition: all 0.2s;
  &:hover {
    background: rgba(194, 160, 97, 0.18);
    transform: translateY(-2px);
  }
}

.copyright {
  background: #1c1712;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
}
.cp-inner {
  height: 52px;
  display: flex;
  align-items: center;
  gap: 20px;
  color: #766a57;
  font-size: 12px;
}
.beian {
  flex: 1;
}
.f-links {
  display: flex;
  gap: 16px;
  a {
    color: #766a57;
    &:hover {
      color: #b7a88d;
    }
  }
}

@media (max-width: $bp-pad) {
  .stats-inner {
    grid-template-columns: repeat(2, 1fr);
    gap: 22px 0;
  }
  .stat:nth-child(3)::before {
    display: none;
  }
  .foot-grid {
    grid-template-columns: 1fr 1fr;
    gap: 30px;
  }
  .brand-col,
  .contact-col {
    grid-column: 1 / -1;
  }
  .cp-inner {
    height: auto;
    flex-direction: column;
    gap: 6px;
    padding-top: 14px;
    padding-bottom: 14px;
    text-align: center;
  }
}
</style>
