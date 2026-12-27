// 统一加购：写购物车 + A13 飞入购物车动画（可选触发元素）
import { useCartStore } from '@/stores/cart'
import { flyToCart } from './flyTo'

export async function cartStoreAdd(
  bookId: string | number,
  quantity = 1,
  sourceEl?: HTMLElement | null
): Promise<void> {
  const cart = useCartStore()
  await cart.add(bookId, quantity)
  if (sourceEl) {
    const target = document.querySelector('#sg-cart-target') as HTMLElement | null
    flyToCart(sourceEl, target)
  }
}
