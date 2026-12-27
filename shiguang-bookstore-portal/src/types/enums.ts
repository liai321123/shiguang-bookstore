// 业务枚举：字符串字面量联合类型 + UI 标签映射
// 严格对齐《技术设计文档 v1.0》§6.5（含 §16.2 勘误表）

// 角色
export type Role = 'READER' | 'ADMIN'

// 用户状态
export type UserStatus = 'NORMAL' | 'BANNED'

// 图书状态：在架 / 下架
export type BookStatus = 'ON_SHELF' | 'OFF_SHELF'

// 借阅状态：借阅中 / 已归还 / 已逾期 / 已丢失
export type BorrowStatus = 'BORROWING' | 'RETURNED' | 'OVERDUE' | 'LOST'

// 预约类型：借书预约 / 进货预约
export type ReservationType = 'BORROW' | 'PURCHASE'

// 预约状态：等待中 / 已到店 / 已完成 / 已取消 / 已过期
export type ReservationStatus =
  | 'WAITING'
  | 'ARRIVED'
  | 'DONE'
  | 'CANCELLED'
  | 'EXPIRED'

// 订单状态
export type OrderStatus =
  | 'PENDING_PAY'
  | 'PAID'
  | 'SHIPPED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REFUNDED'

// 支付方式：支付宝 / 微信 / 模拟支付（Mock/线下）
export type PayMethod = 'ALIPAY' | 'WECHAT' | 'MOCK'

// 购买类型：借阅 / 购买
export type PurchaseType = 'BORROW' | 'SALE'

// 库存类型
export type StockType = 'BORROW' | 'SALE'

// 评论状态
export type ReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

// 通知类型：临期提醒 / 预约到书 / 书集推荐 / 系统通知
export type NotificationType = 'DUE' | 'ARRIVAL' | 'BOOKSET' | 'SYSTEM'

// 学段标签（读者画像）：学生 / 职场 / 转型期
export type Stage = 'STUDENT' | 'WORKPLACE' | 'TRANSITION'

// 首页书架类型
export type ShelfType = 'HOT' | 'NEW' | 'RANDOM'

// 榜单类型：借阅榜 / 销售榜
export type RankType = 'BORROW' | 'SALE'

// 行为类型（用户画像采集）
export type Behavior =
  | 'VIEW_BOOK'
  | 'BORROW_BOOK'
  | 'BUY_BOOK'
  | 'RATE_BOOK'
  | 'REVIEW_BOOK'
  | 'COLLECT_BOOKLIST'
  | 'CHAT_WITH_AI'

// ============ UI 标签映射 ============
export const USER_STATUS_LABEL: Record<UserStatus, string> = {
  NORMAL: '正常',
  BANNED: '已封禁'
}

export const BOOK_STATUS_LABEL: Record<BookStatus, string> = {
  ON_SHELF: '在架',
  OFF_SHELF: '已下架'
}

export const BORROW_STATUS_LABEL: Record<BorrowStatus, string> = {
  BORROWING: '借阅中',
  RETURNED: '已归还',
  OVERDUE: '已逾期',
  LOST: '已丢失'
}

export const RESERVATION_STATUS_LABEL: Record<ReservationStatus, string> = {
  WAITING: '等待中',
  ARRIVED: '已到店',
  DONE: '已完成',
  CANCELLED: '已取消',
  EXPIRED: '已过期'
}

export const RESERVATION_TYPE_LABEL: Record<ReservationType, string> = {
  BORROW: '借书预约',
  PURCHASE: '进货预约'
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAY: '待支付',
  PAID: '已支付',
  SHIPPED: '已发货',
  COMPLETED: '已完成',
  CANCELLED: '已取消',
  REFUNDED: '已退款'
}

export const PAY_METHOD_LABEL: Record<PayMethod, string> = {
  ALIPAY: '支付宝',
  WECHAT: '微信支付',
  MOCK: '模拟支付'
}

export const PURCHASE_TYPE_LABEL: Record<PurchaseType, string> = {
  BORROW: '借阅',
  SALE: '购买'
}

export const NOTIFICATION_TYPE_LABEL: Record<NotificationType, string> = {
  DUE: '临期提醒',
  ARRIVAL: '预约到书',
  BOOKSET: '书集推荐',
  SYSTEM: '系统通知'
}

export const STAGE_LABEL: Record<Stage, string> = {
  STUDENT: '在校学生',
  WORKPLACE: '职场进阶',
  TRANSITION: '转型过渡'
}

// 订单状态流转对应的主题色（tag type 映射）
export const ORDER_STATUS_TAG_TYPE: Record<OrderStatus, 'primary' | 'success' | 'warning' | 'info' | 'danger'> = {
  PENDING_PAY: 'warning',
  PAID: 'primary',
  SHIPPED: 'primary',
  COMPLETED: 'success',
  CANCELLED: 'info',
  REFUNDED: 'info'
}

export const BORROW_STATUS_TAG_TYPE: Record<BorrowStatus, 'primary' | 'success' | 'warning' | 'info' | 'danger'> = {
  BORROWING: 'primary',
  RETURNED: 'success',
  OVERDUE: 'danger',
  LOST: 'danger'
}
