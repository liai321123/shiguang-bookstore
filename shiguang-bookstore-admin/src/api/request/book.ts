import http from '@/api/http'
import type { BookVO, BookDetailVO, PageQuery, PageResult } from '@/types'

/** 图书列表查询条件（GET query 参数，Spring 按字段名自动绑定到后端 BookQueryDTO） */
export interface BookQuery extends PageQuery {
  keyword?: string
  categoryId?: string
  status?: string
}

export interface BookSavePayload {
  isbn: string
  title: string
  author: string
  publisher: string
  publishYear: number
  categoryId: string
  /** 内容标签（契约：string[]，后端在 service 层 join 成逗号分隔存入 DB） */
  tags: string[]
  cover: string
  price: number
  stockBorrow: number
  stockSale: number
  status: string
  description?: string
  catalog?: string
  trialContent?: string
  warningThreshold?: number
}

// 图书管理接口（前缀 /api/admin/books）
export const bookApi = {
  /**
   * 分页查询图书：GET + query 参数，路径保持 /api/admin/books 不变。
   * 注意：浏览器不允许 GET 携带 JSON body（实测 XHR 静默丢 body、fetch 直接抛错），
   * 因此后端 BookQueryDTO 不加 @RequestBody，靠 Spring 按字段名自动绑定 query 参数。
   */
  list(query: BookQuery): Promise<PageResult<BookVO>> {
    return http.get<PageResult<BookVO>>('/api/admin/books', query)
  },
  detail(id: string): Promise<BookDetailVO> {
    return http.get<BookDetailVO>(`/api/admin/books/${id}`)
  },
  create(data: BookSavePayload): Promise<BookVO> {
    return http.post<BookVO>('/api/admin/books', data)
  },
  update(id: string, data: BookSavePayload): Promise<BookVO> {
    return http.put<BookVO>(`/api/admin/books/${id}`, data)
  },
  remove(id: string): Promise<void> {
    return http.delete<void>(`/api/admin/books/${id}`)
  },
  updateStatus(id: string, status: string): Promise<void> {
    return http.patch<void>(`/api/admin/books/${id}/status`, { status })
  },
  /**
   * 上传封面图片：FormData 携带图片字节流 + 条目 id（axios 自动设 multipart/form-data）。
   * 后端按 {id}.{ext} 落盘，返回可直接访问的静态路径（如 /covers/3.png），
   * 调用方把返回值写进表单 cover 字段，随图书更新一起入库。
   * 用 id 而非 ISBN 命名：ISBN 可修改，改名会让旧文件成"图片孤儿"；id 不可变，文件与条目一一对应。
   */
  uploadCover(file: File, id: string): Promise<string> {
    const form = new FormData()
    form.append('file', file)
    form.append('id', id)
    return http.post<string>('/api/admin/books/img/import', form)
  },
  /**
   * Excel 批量导入图书。
   * 前端用 FormData 包装文件，axios 自动设为 multipart/form-data。
   * 注意：不能复用 http.post 的默认封装，需直接用 axios 实例，
   *      因为响应拦截器对非标准结构（文件流）会直接返回，这里是标准 JSON。
   */
  import(file: File): Promise<BookImportResult> {
    const form = new FormData()
    form.append('file', file)
    return http.post<BookImportResult>('/api/admin/books/import', form)
  },
  /**
   * 下载导入模板（GET /api/admin/books/template）。
   * 后端动态生成含必填标记和校验批注的 xlsx 文件流。
   * 和导出一样走 http.download（带 token + blob 响应），不能用 window.open（不带 Authorization 头）。
   */
  downloadTemplate(): Promise<{ blob: Blob; filename: string }> {
    return http.download('/api/admin/books/template', undefined, '图书导入模板.xlsx')
  },

  /**
   * 按筛选条件导出图书 Excel（TDD §9.1 第 9 项）。
   * 走 http.download：responseType=blob，从 Content-Disposition 解析文件名。
   * 返回 { blob, filename }，调用方用 URL.createObjectURL 触发浏览器下载。
   */
  exportBooks(query?: BookExportQuery): Promise<{ blob: Blob; filename: string }> {
    return http.download('/api/admin/books/export', query as Record<string, unknown> | undefined)
  }
}

/** 图书导出筛选条件（对应后端 BookExportQueryVO） */
export interface BookExportQuery {
  /** 书名 / 作者 / ISBN 模糊匹配 */
  keyword?: string
  /** 分类筛选 */
  categoryId?: string
  /** 状态：ON_SHELF / OFF_SHELF */
  status?: string
  /** true 时仅导出库存低于预警阈值的图书 */
  lowStock?: boolean
}

/** Excel 导入结果（对应后端 BookImportResultVO） */
export interface BookImportResult {
  /** Excel 数据总行数 */
  total: number
  /** 成功条数 */
  successCount: number
  /** 失败条数 */
  failCount: number
  /** 失败明细 */
  errors: BookImportFailedRow[]
}

/** 单条导入失败记录 */
export interface BookImportFailedRow {
  /** Excel 行号（表头为第 1 行，数据从第 2 行起） */
  row: number
  /** 该行的 ISBN（便于定位） */
  isbn: string
  /** 该行的书名 */
  title: string
  /** 失败原因 */
  reason: string
}
