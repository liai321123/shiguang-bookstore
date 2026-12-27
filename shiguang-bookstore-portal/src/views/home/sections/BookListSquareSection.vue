<script setup lang="ts">
// 书单广场：读者书单精致卡（M2 数据就绪前也可空态引导）
import type { BookListVO } from '@/types'
import SectionHeader from '@/components/base/SectionHeader.vue'
import BookCover from '@/components/base/BookCover.vue'

defineProps<{ booklists: BookListVO[] }>()
</script>

<template>
  <section id="booklists" class="home-section">
    <SectionHeader title="书单广场" en-title="READER LISTS" accent="gold" more-link="/user/booklists">
      <template #extra>
        <span class="bl-hint">读者把喜欢的书，整理成了书单</span>
      </template>
    </SectionHeader>

    <div v-if="booklists.length" class="bl-grid">
      <article v-for="l in booklists" :key="l.id" class="bl-card v-reveal">
        <div class="bl-top">
          <span class="bl-cover">
            <BookCover :src="l.cover" :title="l.name" />
          </span>
          <div class="bl-info">
            <h3 class="font-serif ellipsis-2">{{ l.name }}</h3>
            <p class="by">{{ l.userNickname }} 的书单</p>
            <p class="stat">{{ l.collectCount }} 人收藏 · {{ l.itemCount ?? l.items.length }} 本</p>
          </div>
        </div>
        <p class="bl-desc ellipsis-2">{{ l.description }}</p>
        <div class="bl-items">
          <span v-for="(it, i) in l.items.slice(0, 6)" :key="it.bookId" class="mini" :style="{ zIndex: 6 - i }">
            <BookCover :src="it.book?.cover" :title="it.book?.title || l.name" />
          </span>
          <span class="more-count" v-if="l.items.length > 6">+{{ l.items.length - 6 }}</span>
        </div>
      </article>
    </div>

    <!-- 空态引导 -->
    <div v-else class="bl-empty v-reveal">
      <div class="empty-book-spines">
        <span v-for="i in 10" :key="i" class="es"></span>
      </div>
      <div class="empty-copy">
        <h3 class="font-serif">书单广场正在布置中</h3>
        <p>把想读的书收进自己的书单，很快就能在这里与其他读者互相串门。</p>
        <router-link to="/user/booklists" class="go">先去整理我的书单 →</router-link>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.bl-hint {
  font-size: 12.5px;
  color: var(--c-ink-3);
}
.bl-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}
.bl-card {
  background: var(--c-card);
  border-radius: var(--r-lg);
  padding: 18px;
  box-shadow: var(--sh-card);
  border: 1px solid transparent;
  transition: transform 0.3s $ease-out-quint, box-shadow 0.3s, border-color 0.3s;
  &:hover {
    transform: translateY(-6px);
    box-shadow: var(--sh-hover);
    border-color: var(--c-gold-soft);
  }
}
.bl-top {
  display: flex;
  gap: 12px;
}
.bl-cover {
  width: 56px;
  flex: none;
}
.bl-info {
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  h3 {
    font-size: 15.5px;
    line-height: 1.45;
  }
}
.by {
  font-size: 12px;
  color: var(--c-gold-deep);
}
.stat {
  font-size: 11.5px;
  color: var(--c-ink-3);
}
.bl-desc {
  margin: 12px 0 14px;
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--c-ink-3);
}
.bl-items {
  display: flex;
  align-items: flex-end;
}
.mini {
  width: 34px;
  margin-right: -10px;
  border-radius: 3px;
  box-shadow: 0 3px 8px rgba(43, 37, 32, 0.22);
  transform: translateY(0);
  transition: transform 0.25s $ease-out-quint;
  &:first-child {
    margin-right: 2px;
  }
}
.bl-card:hover .mini {
  &:nth-child(odd) {
    transform: translateY(-5px) rotate(-3deg);
  }
  &:nth-child(even) {
    transform: translateY(2px) rotate(3deg);
  }
}
.more-count {
  align-self: center;
  margin-left: 14px;
  font-size: 12px;
  color: var(--c-ink-3);
}

/* 空态 */
.bl-empty {
  display: flex;
  align-items: center;
  gap: 26px;
  background:
    linear-gradient(135deg, var(--c-paper), #f3ecdf);
  border-radius: var(--r-lg);
  padding: 30px 34px;
  border: 1px dashed var(--c-line);
}
.empty-book-spines {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  flex: none;
  height: 130px;
  .es {
    width: 26px;
    border-radius: 4px 4px 0 0;
    background: linear-gradient(180deg, var(--c-gold), var(--c-gold-deep));
    opacity: 0.55;
    animation: sg-float-y 4.5s ease-in-out infinite;
    @for $i from 1 through 10 {
      &:nth-child(#{$i}) {
        height: 60px + $i * 7px;
        animation-delay: -#{$i * 0.32}s;
      }
    }
  }
}
.empty-copy {
  h3 {
    font-size: 20px;
  }
  p {
    margin: 10px 0 18px;
    color: var(--c-ink-3);
    font-size: 13.5px;
    line-height: 1.8;
  }
}
.go {
  display: inline-block;
  height: 38px;
  padding: 0 22px;
  border-radius: var(--r-pill);
  background: linear-gradient(135deg, var(--c-brand), var(--c-brand-deep));
  color: #fff;
  font-size: 13.5px;
  line-height: 38px;
  box-shadow: 0 8px 20px rgba(176, 74, 54, 0.28);
  transition: transform 0.2s $ease-out-quint, filter 0.2s;
  &:hover {
    transform: translateY(-2px);
    filter: brightness(1.06);
  }
}

@media (max-width: $bp-pc) {
  .bl-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: $bp-pad) {
  .bl-grid {
    grid-template-columns: 1fr;
  }
  .bl-empty {
    flex-direction: column;
    text-align: center;
  }
}
</style>
