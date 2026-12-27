// 通用 API 响应/分页类型与各业务 VO 定义
// 对齐《技术设计文档 v1.0》§7/§8（含 §16.3 门户聚合字段增补）

// 统一响应结构
export interface ApiResponse<T = unknown> {
  code: number
  message: string
  data: T
}

// 通用分页查询
export interface PageQuery {
  page?: number
  pageSize?: number
  // 允许业务模块携带额外过滤字段
  [key: string]: unknown
}

// 统一分页结果
export interface PageResult<T> {
  total: number
  page: number
  pageSize: number
  list: T[]
}

// ============== 分类 ==============
export interface CategoryVO {
  id: string
  name: string
  parentId: string
  sort: number
  children?: CategoryVO[]
  // 分类页运营扩展（可选）
  bookCount?: number
}

// ============== 图书 ==============
export interface BookVO {
  id: string
  isbn: string
  title: string
  author: string
  publisher: string
  publishYear: number
  categoryId: string
  categoryName: string
  tags: string[]
  cover: string
  price: number
  stockBorrow: number
  stockSale: number
  status: string
  avgRating: number
  reviewCount: number
}

// 图书详情（在 BookVO 基础上追加）
export interface BookDetailVO extends BookVO {
  description?: string
  catalog?: string[]
  trialContent?: string
  warningThreshold?: number
  purchaseDate?: string
  similarBooks?: BookVO[]
}

// 图书筛选查询参数（§8.2）
export interface BookQueryParams extends PageQuery {
  keyword?: string
  categoryId?: string
  minPrice?: number
  maxPrice?: number
  publishYearFrom?: number
  publishYearTo?: number
  // BORROW 仅看可借 / SALE 仅看可买
  available?: 'BORROW' | 'SALE'
  tags?: string
  sort?: 'default' | 'sales' | 'new' | 'rating' | 'price_asc' | 'price_desc'
}

// ============== 用户 ==============
export interface UserVO {
  id: string
  username: string
  nickname: string
  avatar: string | null
  phone: string
  role: string
  status: string
  mbti?: string | null
  major?: string | null
  stage?: string | null
  goalTags: string[]
  tagsConfirmed: boolean
}

export interface LoginDTO {
  username: string
  password: string
}

export interface RegisterDTO {
  username: string
  password: string
  nickname?: string
  phone?: string
}

export interface LoginResult {
  token: string
  user: UserVO
}

export interface ProfileUpdateDTO {
  nickname?: string
  avatar?: string
  phone?: string
  mbti?: string
  major?: string
  stage?: string
  goalTags?: string[]
}

// ============== 评论 ==============
export interface ReviewVO {
  id: string
  bookId: string
  userId: string
  userNickname: string
  userAvatar: string
  rating: number
  content: string
  status: string
  createTime: string
}

export interface ReviewCreateDTO {
  rating: number
  content: string
}

// ============== 首页聚合 ==============
export interface BannerVO {
  id: string
  title: string
  subtitle?: string;
  imageUrl?: string | null
  linkUrl?: string
  themeColor?: string
  sort?: number
}

// §16.3：Header 公告条
export interface NoticeVO {
  id: string
  title: string
  linkUrl?: string | null
}

// 书架条目（BookVO + 推荐理由）
export interface ShelfItemVO extends BookVO {
  shelfReason?: string
}

// 榜单条目
export interface RankItemVO {
  rank: number
  hotCount: number
  book: BookVO
}

// 推荐区块
export interface RecommendBlock {
  title: string
  basis: string | null
  books: ShelfItemVO[]
}

// 书集（套装）
export interface BookSetItemVO {
  bookId: string
  reason: string
  sort: number
  book: BookVO
}

export interface BookSetVO {
  id: string
  name: string
  description: string
  cover: string
  tagMbti?: string
  tagMajor?: string
  tagStage?: string
  tagGoals: string[]
  source: string
  items: BookSetItemVO[]
}

// 用户书单
export interface BookListItemVO {
  bookId: string
  note?: string
  sort: number
  book?: BookVO
}

export interface BookListVO {
  id: string
  name: string
  description: string
  cover: string
  userId: string
  userNickname: string
  isPublic: boolean
  collectCount: number
  itemCount?: number
  items: BookListItemVO[]
}

// 首页聚合数据（§8.1 + §16.3）
export interface HomeData {
  banners: BannerVO[]
  notices: NoticeVO[]
  recommend: RecommendBlock
  booksets: BookSetVO[]
  classic: ShelfItemVO[]
  newBooks: ShelfItemVO[]
  borrowRank: RankItemVO[]
  saleRank: RankItemVO[]
  // M2 书单广场楼层（M1 可空数组）
  booklists?: BookListVO[]
  // Mock 扩展：书摘轮播
  quote?: { content: string; source: string }
}

// 搜索联想
export interface SuggestResult {
  hotKeywords?: string[]
  books: Pick<BookVO, 'id' | 'title' | 'author' | 'cover'>[]
}

// ============== 借阅 ==============
export interface BorrowVO {
  id: string
  bookId: string
  book: BookVO
  borrowDate: string
  dueDate: string
  returnDate?: string
  renewCount: number
  status: string
  fine: number
}

export interface BorrowCreateDTO {
  bookId: string
}

export interface BorrowRules {
  limit: number
  borrowDays: number
  renewCount: number
  renewDays: number
  finePerDay: number
  description?: string
}

// ============== 订单 ==============
export interface OrderItemVO {
  id: string
  bookId: string
  quantity: number
  unitPrice: number
  subtotal: number
  purchaseType?: 'SALE'
  book: BookVO
}

export interface OrderVO {
  id: string
  orderNo: string
  items: OrderItemVO[]
  totalAmount: number
  payMethod: string | null
  payTime?: string
  transactionId?: string
  status: string
  createTime: string
  remark?: string
}

export interface OrderCreateDTO {
  // 二选一：购物车结算传 cartItemIds，直接购买传 items
  cartItemIds?: string[]
  items?: { bookId: string; quantity: number }[]
  remark?: string
}

export interface OrderCreateResult {
  orderId: string
  orderNo: string
  totalAmount: number
  status: string
  expireSeconds: number
}

// ============== 购物车 ==============
export interface CartItemVO {
  id: string
  bookId: string
  quantity: number
  selected: boolean
  book: BookVO
}

export interface CartAddDTO {
  bookId: string
  quantity?: number
}

// ============== 通知 ==============
export interface NotificationVO {
  id: string
  type: string
  title: string
  content: string
  isRead: boolean
  createTime: string
  linkUrl?: string
}

// ============== 预约 ==============
export interface ReservationVO {
  id: string
  bookId: string
  type: string
  status: string
  queueNo?: number
  createTime: string
  expireTime?: string
  remark?: string
  book?: BookVO
}

export interface ReservationCreateDTO {
  bookId: string
  type: 'BORROW' | 'PURCHASE'
  remark?: string
}

// ============== AI ==============
export interface ChatMessageVO {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  createTime: string
  pending?: boolean
  // 助手回复关联推荐的书
  books?: AiRecommendedBook[]
}

export interface AiRecommendedBook {
  bookId: string
  reason: string
  book: BookVO
}

export interface AiSessionVO {
  id: string
  title: string
  createTime: string
  updateTime: string
}

export interface AiAskDTO {
  content: string
  contextBookIds?: string[]
}

export interface AiAskResult {
  sessionId: string
  content: string
  books: AiRecommendedBook[]
}

// ============== 用户画像 ==============
export interface UserPortraitVO {
  stage?: string
  major?: string
  mbti?: string
  goalTags: string[]
  preferredCategories: { categoryId: string; categoryName: string; weight: number }[]
  borrowCount: number
  purchaseCount: number
  totalSpent: number
  summary: string
}
