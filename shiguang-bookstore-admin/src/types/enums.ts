// 业务枚举：统一使用字符串字面量联合类型（与 portal 端一致，便于对齐）
// 对应《技术设计文档-时光书店-v1.0.md》§6.5

export type Role = 'ADMIN' | 'USER'

export type UserStatus = 'ACTIVE' | 'DISABLED'

export type BookStatus = 'ON_SHELF' | 'OFF_SHELF' | 'OUT_OF_STOCK'

export type BorrowStatus = 'BORROWING' | 'RETURNED' | 'OVERDUE'

export type ReservationType = 'IN_STORE' | 'BORROW'

export type ReservationStatus = 'PENDING' | 'FULFILLED' | 'CANCELLED' | 'EXPIRED'

export type OrderStatus = 'PENDING' | 'PAID' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED' | 'REFUNDED'

export type PayMethod = 'WECHAT' | 'ALIPAY' | 'BALANCE'

export type PurchaseType = 'PURCHASE' | 'RETURN'

export type StockType = 'IN' | 'OUT' | 'ADJUST'

export type ReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export type NotificationType = 'SYSTEM' | 'ORDER' | 'BORROW' | 'RESERVATION' | 'REVIEW'

export type ReportType = 'BOOK' | 'REVIEW' | 'USER' | 'COMMENT'

export type Stage = 'FRESHMAN' | 'SOPHOMORE' | 'JUNIOR' | 'SENIOR' | 'GRADUATE' | 'OTHER'

export type Behavior = 'VIEW' | 'BORROW' | 'BUY' | 'COLLECT' | 'RATE' | 'REVIEW'
