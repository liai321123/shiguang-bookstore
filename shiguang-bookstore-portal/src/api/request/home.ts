// 首页聚合与楼层接口（TDD §8.1 + §16.3）
import http from '../http'
import type {
  HomeData,
  RecommendBlock,
  BannerVO,
  NoticeVO,
  RankItemVO,
  RankType,
  ShelfType,
  ShelfItemVO,
  PageResult
} from '@/types'

export const homeApi = {
  // 首页一次聚合
  getHome(): Promise<HomeData> {
    return http.get('/portal/home')
  },
  // 换一批推荐
  getRecommend(seed = 0): Promise<RecommendBlock> {
    return http.get('/portal/recommend', { params: { seed } })
  },
  getBanners(): Promise<BannerVO[]> {
    return http.get('/portal/banners')
  },
  // 书架：classic 经典热门 / new 新书 / category 分类精选
  getShelves(
    type: ShelfType | 'classic',
    params?: { categoryId?: string; page?: number; pageSize?: number }
  ): Promise<PageResult<ShelfItemVO>> {
    return http.get('/portal/shelves', { params: { type: type.toLowerCase(), ...params } })
  },
  // 榜单：BORROW 借阅榜 / SALE 销售榜
  getRanks(type: RankType): Promise<RankItemVO[]> {
    return http.get('/portal/ranks', { params: { type: type.toLowerCase() } })
  },
  // 公告（一般随 home 聚合返回，独立刷新时备用）
  async getNotices(): Promise<NoticeVO[]> {
    try {
      return await http.get('/portal/notices')
    } catch {
      return []
    }
  }
}
