// 通用接口类型 + 各业务 VO（与 portal 端保持一致，ID 一律 string）
// 对应《技术设计文档-时光书店-v1.0.md》§6.6 / §9

/** 统一响应体 */
export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

/** 分页查询参数（page/pageSize 为必填，其余可任意扩展） */
export interface PageQuery {
  page: number
  pageSize: number
  [key: string]: unknown
}

/** 分页结果 */
export interface PageResult<T> {
  total: number
  page: number
  pageSize: number
  list: T[]
}

/** 图书（列表/详情基础字段） */
export interface BookVO {
  id: string
  isbn: string
  title: string
  author: string
  publisher: string
  publishYear: number
  categoryId: string
  categoryName: string
  /** 内容标签（契约：string[]，DB 中为逗号分隔字符串，由后端 split/join） */
  tags: string[]
  cover: string
  price: number
  stockBorrow: number
  stockSale: number
  status: string
  avgRating: number
  reviewCount: number
}

/** 图书详情：在 BookVO 基础上追加字段 */
export interface BookDetailVO extends BookVO {
  description: string
  catalog: string
  trialContent: string
  warningThreshold: number
  purchaseDate: string
  similarBooks: BookVO[]
}

/** 用户 */
export interface UserVO {
  id: string
  username: string
  nickname: string
  avatar: string
  phone: string
  role: string
  status: string
  mbti: string
  major: string
  stage: string
  goalTags: string[]
  tagsConfirmed: boolean
}

/** 评论 */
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

/** 书单集（智能推荐/编辑精选） */
export interface BookSetItem {
  bookId: string
  book: BookVO
  reason: string
  sort: number
}

export interface BookSetVO {
  id: string
  name: string
  description: string
  cover: string
  tagMbti: string
  tagMajor: string
  tagStage: string
  tagGoals: string[]
  source: string
  items: BookSetItem[]
}

/** 用户书单 */
export interface BookListVO {
  id: string
  name: string
  description: string
  cover: string
  userId: string
  userNickname: string
  isPublic: boolean
  collectCount: number
  items: unknown[]
}

/** 分类 */
export interface CategoryVO {
  id: string
  name: string
  parentId: string
  sort: number
  children: CategoryVO[]
}

/** 采购单 */
export interface PurchaseVO {
  id: string
  supplierId: string
  supplierName: string
  bookId: string
  bookTitle: string
  quantity: number
  unitPrice: number
  totalPrice: number
  type: string
  status: string
  createTime: string
}

/** 供应商 */
export interface SupplierVO {
  id: string
  name: string
  contact: string
  phone: string
  address: string
  remark: string
}

/** 订单 */
export interface OrderVO {
  id: string
  orderNo: string
  userId: string
  userNickname: string
  totalAmount: number
  payMethod: string
  status: string
  createTime: string
  items: OrderItemVO[]
}

export interface OrderItemVO {
  id: string
  bookId: string
  bookTitle: string
  quantity: number
  unitPrice: number
}

/** 借阅记录 */
export interface BorrowRecordVO {
  id: string
  bookId: string
  bookTitle: string
  userId: string
  userNickname: string
  borrowTime: string
  dueTime: string
  returnTime: string
  status: string
}

/** 预约 */
export interface ReservationVO {
  id: string
  bookId: string
  bookTitle: string
  userId: string
  userNickname: string
  type: string
  status: string
  createTime: string
}

/** 通知 */
export interface NotificationVO {
  id: string
  title: string
  content: string
  type: string
  isRead: boolean
  createTime: string
}

/** 运营位 Banner */
export interface BannerVO {
  id: string
  title: string
  imageUrl: string
  linkUrl: string
  sort: number
  status: string
}

/** 系统配置 */
export interface SysConfigVO {
  id: string
  configKey: string
  configValue: string
  remark: string
}

/** 健康度报告（M3） */
export interface HealthReportVO {
  id: string
  reportDate: string
  score: number
  summary: string
}
