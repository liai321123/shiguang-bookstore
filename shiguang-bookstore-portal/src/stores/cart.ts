// 购物车 store：与后端/Mock 同步，Header 角标与结算页共用
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { CartItemVO } from '@/types'
import { cartApi } from '@/api/request/cart'

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItemVO[]>([])
  const loaded = ref(false)

  // 角标按件数累计
  const count = computed(() => items.value.reduce((s, i) => s + i.quantity, 0))
  const selectedItems = computed(() => items.value.filter((i) => i.selected))
  const selectedCount = computed(() =>
    selectedItems.value.reduce((s, i) => s + i.quantity, 0)
  )
  const totalAmount = computed(() =>
    selectedItems.value.reduce((s, i) => s + i.book.price * i.quantity, 0)
  )
  const allSelected = computed(
    () => items.value.length > 0 && items.value.every((i) => i.selected)
  )

  async function fetchCart(force = false): Promise<void> {
    if (loaded.value && !force) return
    items.value = await cartApi.getCart()
    loaded.value = true
  }

  async function add(bookId: string | number, quantity = 1): Promise<void> {
    items.value = await cartApi.addItem(bookId, quantity)
    loaded.value = true
  }

  async function update(id: string, payload: { quantity?: number; selected?: boolean }): Promise<void> {
    items.value = await cartApi.updateItem(id, payload)
  }

  async function toggleAll(selected: boolean): Promise<void> {
    // 逐条同步（契约为单条更新），失败不阻塞 UI
    await Promise.all(items.value.map((i) => cartApi.updateItem(i.id, { selected })))
    items.value = items.value.map((i) => ({ ...i, selected }))
  }

  async function remove(id: string): Promise<void> {
    items.value = await cartApi.removeItem(id)
  }

  function clear(): void {
    items.value = []
    loaded.value = false
  }

  return {
    items,
    loaded,
    count,
    selectedItems,
    selectedCount,
    totalAmount,
    allSelected,
    fetchCart,
    add,
    update,
    toggleAll,
    remove,
    clear
  }
})
