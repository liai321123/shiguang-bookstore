// 借阅与预约（TDD §8.3）
import http from '../http'
import type {
  BorrowVO,
  BorrowRules,
  BorrowStatus,
  ReservationVO,
  ReservationCreateDTO
} from '@/types'

export const borrowApi = {
  // 借阅规则
  getRules(): Promise<BorrowRules> {
    return http.get('/user/borrows/rules')
  },
  // 我的借阅（可按 status 筛选）
  getBorrows(status?: BorrowStatus | ''): Promise<BorrowVO[]> {
    return http.get('/user/borrows', { params: status ? { status } : {} })
  },
  // 借书
  borrowBook(bookId: string | number): Promise<BorrowVO> {
    return http.post('/user/borrows', { bookId: String(bookId) })
  },
  // 还书
  returnBook(id: string): Promise<BorrowVO> {
    return http.post(`/user/borrows/${id}/return`)
  },
  // 续借
  renewBook(id: string): Promise<BorrowVO> {
    return http.post(`/user/borrows/${id}/renew`)
  }
}

export const reservationApi = {
  getList(): Promise<ReservationVO[]> {
    return http.get('/user/reservations')
  },
  create(data: ReservationCreateDTO): Promise<ReservationVO> {
    return http.post('/user/reservations', data)
  },
  cancel(id: string): Promise<ReservationVO> {
    return http.put(`/user/reservations/${id}/cancel`)
  }
}
