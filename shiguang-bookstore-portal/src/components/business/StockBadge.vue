<script setup lang="ts">
// 库存角标：可借竹绿 / 可买柿橙 / 售罄墨灰；双状态可同时显示
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    stockBorrow?: number
    stockSale?: number
    size?: 'sm' | 'md'
    // 竖排（书卡用）/ 横排（详情用）
    layout?: 'col' | 'row'
  }>(),
  { stockBorrow: 0, stockSale: 0, size: 'sm', layout: 'col' }
)

const canBorrow = computed(() => props.stockBorrow > 0)
const canBuy = computed(() => props.stockSale > 0)
const soldOut = computed(() => !canBorrow.value && !canBuy.value)
</script>

<template>
  <div class="stock-badge" :class="[`is-${size}`, `is-${layout}`]">
    <span v-if="canBorrow" class="tag borrow">
      <i class="dot"></i>可借 {{ stockBorrow }}
    </span>
    <span v-if="canBuy" class="tag sale">
      <i class="dot"></i>可买 {{ stockSale }}
    </span>
    <span v-if="soldOut" class="tag none">暂无可借/购</span>
  </div>
</template>

<style scoped lang="scss">
.stock-badge {
  display: inline-flex;
  gap: 4px;
  &.is-col {
    flex-direction: column;
    align-items: flex-start;
  }
}
.tag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  border-radius: var(--r-pill);
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
  .dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: currentColor;
  }
  &.borrow {
    color: var(--c-borrow);
    background: var(--c-borrow-soft);
  }
  &.sale {
    color: var(--c-sale);
    background: var(--c-sale-soft);
  }
  &.none {
    color: var(--c-ink-3);
    background: #ece7dd;
  }
}
.is-sm .tag {
  font-size: 11px;
  padding: 1px 8px;
}
.is-md .tag {
  font-size: 13px;
  padding: 3px 12px;
}
.is-row {
  flex-direction: row;
  flex-wrap: wrap;
}
</style>
