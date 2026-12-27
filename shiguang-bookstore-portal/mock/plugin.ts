// 时光书店 Portal Mock 中间件（自研，无第三方依赖）
// 开关：.env.development 的 VITE_USE_MOCK=true；关闭时直接 next() 透传 proxy。
// 路径与响应严格对齐 TDD §7/§8；统一 {code,message,data} 包裹。
import type { Plugin } from 'vite'
import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  BOOKS,
  allBooks,
  categories,
  findBook,
  toBookVO,
  similarBooks,
  banners,
  notices,
  quotes,
  booksets,
  booklists,
  borrowRank,
  saleRank,
  hotShelf,
  newShelf,
  randomShelf,
  HOT_MAP,
  demoUsers,
  publicUser,
  seedReviews,
  loadState,
  saveState,
  type MockUser
} from './db'
import type {
  BookVO,
  BookDetailVO,
  BookQueryParams,
  ChatMessageVO,
  BorrowRules
} from '../src/types'

const RULES: BorrowRules = {
  limit: 5,
  borrowDays: 30,
  renewCount: 1,
  renewDays: 15,
  finePerDay: 0.5,
  description: '每位读者最多在借 5 本，借期 30 天，可续借 1 次（15 天），逾期罚金 0.5 元/天。'
}

const state = loadState()
const registeredUsers = new Map<string, MockUser>()
function persist(): void {
  saveState(state)
}

// AI 会话（内存）
interface AiSession {
  id: string
  title: string
  createTime: string
  updateTime: string
  messages: ChatMessageVO[]
}
const aiSessions = new Map<string, AiSession[]>()

// ---------- 工具 ----------
function now(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

function afterDays(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

function ok(res: ServerResponse, data: unknown = null): void {
  const body = JSON.stringify({ code: 0, message: 'success', data })
  res.statusCode = 200
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(body)
}

function fail(res: ServerResponse, code: number, message: string, http = 200): void {
  res.statusCode = http
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify({ code, message, data: null }))
}

function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    let raw = ''
    req.on('data', (c) => (raw += c))
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        resolve({})
      }
    })
  })
}

function getUser(req: IncomingMessage): MockUser | null {
  const h = req.headers.authorization || ''
  const m = h.match(/^Bearer mock-token-(\d+)$/)
  if (!m) return null
  const id = m[1]
  return registeredUsers.get(id) || demoUsers.find((u) => u.id === id) || null
}

function requireAuth(req: IncomingMessage, res: ServerResponse): MockUser | null {
  const u = getUser(req)
  if (!u) {
    fail(res, 4000, '未登录或登录已过期', 401)
    return null
  }
  return u
}

function paged<T>(list: T[], page: number, pageSize: number) {
  const start = (page - 1) * pageSize
  return { total: list.length, page, pageSize, list: list.slice(start, start + pageSize) }
}

// ---------- 图书检索 ----------
function queryBooks(params: BookQueryParams) {
  const keyword = (params.keyword || '').trim().toLowerCase()
  const tags = (params.tags || '').split(',').map((t) => t.trim()).filter(Boolean)
  let list = allBooks.filter((b) => b.status === 'ON_SHELF')

  if (keyword) {
    list = list.filter(
      (b) =>
        b.title.toLowerCase().includes(keyword) ||
        b.author.toLowerCase().includes(keyword) ||
        b.isbn.includes(keyword) ||
        b.publisher.toLowerCase().includes(keyword)
    )
  }
  if (params.categoryId) list = list.filter((b) => b.categoryId === String(params.categoryId))
  if (params.minPrice !== undefined) list = list.filter((b) => b.price >= Number(params.minPrice))
  if (params.maxPrice !== undefined) list = list.filter((b) => b.price <= Number(params.maxPrice))
  if (params.publishYearFrom !== undefined)
    list = list.filter((b) => b.publishYear >= Number(params.publishYearFrom))
  if (params.publishYearTo !== undefined)
    list = list.filter((b) => b.publishYear <= Number(params.publishYearTo))
  if (params.available === 'BORROW') list = list.filter((b) => b.stockBorrow > 0)
  if (params.available === 'SALE') list = list.filter((b) => b.stockSale > 0)
  if (tags.length) list = list.filter((b) => tags.every((t) => b.tags.includes(t)))

  switch (params.sort) {
    case 'sales':
      list = [...list].sort((a, b) => HOT_MAP[b.id] - HOT_MAP[a.id])
      break
    case 'new':
      list = [...list].sort((a, b) => (a.purchaseDate! < b.purchaseDate! ? 1 : -1))
      break
    case 'rating':
      list = [...list].sort((a, b) => b.avgRating - a.avgRating)
      break
    case 'price_asc':
      list = [...list].sort((a, b) => a.price - b.price)
      break
    case 'price_desc':
      list = [...list].sort((a, b) => b.price - a.price)
      break
    default:
      list = [...list].sort((a, b) => HOT_MAP[b.id] - HOT_MAP[a.id])
  }

  const page = Number(params.page || 1)
  const pageSize = Number(params.pageSize || 12)
  return paged(list.map(toBookVO), page, pageSize)
}

// ---------- 评论 ----------
const allSeedReviews = seedReviews()
function reviewsOf(bookId: string) {
  return [...state.extraReviews, ...allSeedReviews]
    .filter((r) => r.bookId === bookId && r.status === 'APPROVED')
    .sort((a, b) => (a.createTime < b.createTime ? 1 : -1))
}

// ---------- AI 话术（M1 关键词规则，只推在库书） ----------
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  '1': ['文学', '小说', '散文', '诗'],
  '2': ['java', 'python', '编程', '计算机', '代码', '程序员', '算法', 'spring', '互联网', '技术'],
  '3': ['历史', '朝代', '通史'],
  '4': ['哲学', '存在', '逻辑', '思辨'],
  '5': ['经济', '管理', '商业', '营销', '金融'],
  '6': ['科普', '科学', '宇宙', '物理', '生物'],
  '7': ['心理', '情绪', '焦虑', '自我', '关系', '性格'],
  '8': ['艺术', '美术', '设计', '音乐', '审美'],
  '9': ['考试', '学习', '教辅', '考研', '英语'],
  '10': ['社会', '人类学', '乡村', '舆论']
}

function aiAnswer(text: string): { content: string; books: { bookId: string; reason: string; book: BookVO }[] } {
  const q = text.toLowerCase()
  // 借书规则
  if (/规则|怎么借|借多久|罚金|续借|逾期/.test(text)) {
    return {
      content:
        `我们的借阅规则是这样的：${RULES.description} ` +
        '在图书详情页点击「立即借阅」即可，库存为 0 时还可以预约，到书后会有站内通知～',
      books: []
    }
  }
  // 推荐
  const matchedCat = Object.entries(CATEGORY_KEYWORDS).find(([, kws]) =>
    kws.some((k) => q.includes(k.toLowerCase()))
  )
  const tokenHit = BOOKS.filter(
    (b) =>
      b.status === 'ON_SHELF' &&
      (b.tags.some((t) => q.includes(t.toLowerCase())) ||
        b.title.toLowerCase().split(/[ :·]/).some((w) => w.length >= 2 && q.includes(w)))
  )
  let pool = matchedCat
    ? BOOKS.filter((b) => b.categoryId === matchedCat[0] && b.status === 'ON_SHELF')
    : []
  pool = [...tokenHit, ...pool]
  const picked: BookDetailVO[] = []
  for (const b of pool) {
    if (!picked.find((x) => x.id === b.id) && b.stockBorrow > 0) picked.push(b)
    if (picked.length >= 3) break
  }
  if (!picked.length) {
    // 兜底：热门
    picked.push(...borrowRank.slice(0, 3).map((r) => findBook(r.book.id)!))
  }
  const reasons = ['和你的兴趣高度匹配，口碑也很好', '同主题里被借阅最多的一本', '入门友好，读起来不费劲']
  const titles = picked.map((b) => `《${b.title}》`).join('、')
  return {
    content:
      `根据你的描述，我从在库书目里挑了 ${picked.length} 本：${titles}。` +
      '它们都是当前可借的书，点击下方书卡可以直接查看详情或借阅。如果你告诉我你的专业或最近的目标，我还能推荐得更准一些～',
    books: picked.map((b, i) => ({ bookId: b.id, reason: reasons[i % reasons.length], book: toBookVO(b) }))
  }
}

// ============================================================
// 路由处理
// ============================================================
async function handle(req: IncomingMessage, res: ServerResponse, url: URL): Promise<boolean> {
  const p = decodeURIComponent(url.pathname)
  const method = req.method || 'GET'
  const q = url.searchParams

  // ---------- 认证 ----------
  if (p === '/api/auth/register' && method === 'POST') {
    const body = await readBody(req)
    const username = String(body.username || '').trim()
    const password = String(body.password || '')
    const nickname = String(body.nickname || username)
    if (username.length < 4) return fail(res, 1002, '用户名至少 4 位'), true
    if (password.length < 6) return fail(res, 1002, '密码至少 6 位'), true
    if (demoUsers.some((u) => u.username === username) || registeredUsers.has(username))
      return fail(res, 1002, '用户名已存在'), true
    const id = String(2000 + registeredUsers.size + 1)
    const u: MockUser = {
      id, username, password, nickname, avatar: '', phone: '',
      role: 'READER', status: 'NORMAL', goalTags: [], tagsConfirmed: false
    }
    registeredUsers.set(username, u)
    registeredUsers.set(id, u)
    return ok(res, { id, username }), true
  }

  if (p === '/api/auth/login' && method === 'POST') {
    const body = await readBody(req)
    const username = String(body.username || '').trim()
    const u =
      registeredUsers.get(username) || demoUsers.find((x) => x.username === username) || null
    if (!u || u.password !== String(body.password || ''))
      return fail(res, 1001, '用户名或密码错误'), true
    if (u.status === 'BANNED') return fail(res, 1003, '账号已被封禁'), true
    return ok(res, { token: `mock-token-${u.id}`, user: publicUser(u) }), true
  }

  if (p === '/api/auth/logout' && method === 'POST') return ok(res), true

  // 当前登录人（§16.5：GET /api/user/profile）
  if (p === '/api/user/profile' && method === 'GET') {
    const u = requireAuth(req, res)
    return u ? (ok(res, publicUser(u)), true) : true
  }
  if (p === '/api/user/profile' && method === 'PUT') {
    const u = requireAuth(req, res)
    if (!u) return true
    const body = await readBody(req)
    for (const k of ['nickname', 'avatar', 'phone', 'mbti', 'major', 'stage', 'goalTags'] as const) {
      if (body[k] !== undefined) (u as Record<string, unknown>)[k] = body[k]
    }
    return ok(res, publicUser(u)), true
  }

  // ---------- 首页与运营 ----------
  if (p === '/api/portal/home') {
    const u = getUser(req)
    return ok(res, {
      banners,
      notices,
      recommend: u
        ? {
            title: 'AI 为你推荐',
            basis: `基于你的 ${[u.mbti, u.major, STAGE_LABEL.get(u.stage || '')].filter(Boolean).join('·') || '阅读'} 画像`,
            books: randomShelf
          }
        : { title: '本周热门', basis: null, books: hotShelf.slice(0, 10) },
      booksets,
      classic: hotShelf,
      newBooks: newShelf,
      borrowRank,
      saleRank,
      booklists,
      quote: quotes[0]
    }), true
  }

  if (p === '/api/portal/recommend') {
    const seedParam = Number(q.get('seed') || 0)
    const n = 10
    const start = (seedParam * 4) % randomShelf.length
    const books = Array.from({ length: n }, (_, i) => randomShelf[(start + i) % randomShelf.length])
    return ok(res, { title: '为你换一批', basis: null, books }), true
  }

  if (p === '/api/portal/banners') return ok(res, banners), true

  if (p === '/api/portal/shelves') {
    const type = (q.get('type') || 'classic').toLowerCase()
    const page = Number(q.get('page') || 1)
    const pageSize = Number(q.get('pageSize') || 10)
    const cid = q.get('categoryId')
    let list
    if (type === 'new') list = newShelf
    else if (type === 'category') {
      const src = cid ? allBooks.filter((b) => b.categoryId === cid) : randomShelf
      list = src.map((b) => ({ ...toBookVO(b), shelfReason: '分类精选' }))
    } else list = hotShelf
    return ok(res, paged(list, page, pageSize)), true
  }

  if (p === '/api/portal/ranks') {
    const type = (q.get('type') || 'borrow').toLowerCase()
    return ok(res, type === 'sale' ? saleRank : borrowRank), true
  }

  if (p === '/api/portal/booksets' && method === 'GET') return ok(res, booksets), true

  const setMatch = p.match(/^\/api\/portal\/booksets\/(\w+)$/)
  if (setMatch && method === 'GET') {
    const s = booksets.find((x) => x.id === setMatch[1])
    if (!s) return fail(res, 2001, '书集不存在'), true
    return ok(res, s), true
  }
  if (p.match(/^\/api\/user\/booksets\/\w+\/collect$/) && method === 'POST')
    return ok(res, { collected: true }), true

  // 书单广场
  if (p === '/api/portal/booklists' && method === 'GET') return ok(res, booklists), true
  const listMatch = p.match(/^\/api\/portal\/booklists\/(\w+)$/)
  if (listMatch && method === 'GET') {
    const l = booklists.find((x) => x.id === listMatch[1])
    if (!l) return fail(res, 2001, '书单不存在'), true
    return ok(res, l), true
  }
  if (p.match(/^\/api\/portal\/booklists\/\w+\/collect$/) && method === 'POST')
    return ok(res, { collected: true }), true

  // 我的书单（M2 简化：默认想读 + 公开书单）
  if (p === '/api/user/booklists' && method === 'GET') {
    const u = requireAuth(req, res)
    if (!u) return true
    const mine = [
      {
        id: 'mine-wish',
        name: '想读',
        description: 'AI 一键想读与收藏的书都会放在这里',
        cover: '',
        userId: u.id,
        userNickname: u.nickname,
        isPublic: false,
        collectCount: 0,
        itemCount: 0,
        items: []
      }
    ]
    return ok(res, mine), true
  }
  if (p.match(/^\/api\/user\/booklists\/[^/]+\/items$/) && method === 'POST')
    return ok(res, { added: true }), true

  // 分类树
  if (p === '/api/portal/categories') return ok(res, categories), true

  // 图书分页检索
  if (p === '/api/portal/books' && method === 'GET') {
    const params: BookQueryParams = Object.fromEntries(q.entries())
    return ok(res, queryBooks(params)), true
  }

  // 搜索联想
  if (p === '/api/portal/search/suggest' && method === 'GET') {
    const kw = (q.get('q') || '').trim().toLowerCase()
    const limit = Number(q.get('limit') || 8)
    const books = kw
      ? allBooks
          .filter(
            (b) =>
              b.status === 'ON_SHELF' &&
              (b.title.toLowerCase().includes(kw) || b.author.toLowerCase().includes(kw))
          )
          .slice(0, limit)
          .map((b) => ({ id: b.id, title: b.title, author: b.author, cover: b.cover }))
      : []
    return ok(res, {
      hotKeywords: ['Java', '心理学', '历史', '自我成长', 'Spring', '推理小说'],
      books
    }), true
  }

  // 图书详情
  const bookMatch = p.match(/^\/api\/portal\/books\/(\d+)$/)
  if (bookMatch && method === 'GET') {
    const b = findBook(bookMatch[1])
    if (!b || b.status === 'OFF_SHELF') return fail(res, 2001, '图书不存在或已下架'), true
    return ok(res, { ...b, similarBooks: similarBooks(b) }), true
  }

  // 图书评论
  const reviewMatch = p.match(/^\/api\/portal\/books\/(\d+)\/reviews$/)
  if (reviewMatch && method === 'GET') {
    const page = Number(q.get('page') || 1)
    const pageSize = Number(q.get('pageSize') || 10)
    return ok(res, paged(reviewsOf(reviewMatch[1]), page, pageSize)), true
  }

  // 发表评论（§8：POST /api/books/{id}/reviews，先入 PENDING）
  const addReviewMatch = p.match(/^\/api\/books\/(\d+)\/reviews$/)
  if (addReviewMatch && method === 'POST') {
    const u = requireAuth(req, res)
    if (!u) return true
    const body = await readBody(req)
    const rating = Number(body.rating || 5)
    const content = String(body.content || '').trim()
    if (!content) return fail(res, 4001, '评论内容不能为空'), true
    state.extraReviews.push({
      id: 'ur' + ++state.idSeq,
      bookId: addReviewMatch[1],
      userId: u.id,
      userNickname: u.nickname,
      userAvatar: u.avatar || '',
      rating,
      content,
      status: 'PENDING',
      createTime: now()
    })
    persist()
    return ok(res, { pending: true, message: '评论已提交，审核通过后展示' }), true
  }

  // 埋点
  if (p === '/api/portal/track' && method === 'POST') return ok(res), true

  // ---------- 借阅 ----------
  if (p === '/api/user/borrows/rules' && method === 'GET') return ok(res, RULES), true

  if (p === '/api/user/borrows' && method === 'GET') {
    const u = requireAuth(req, res)
    if (!u) return true
    const status = q.get('status')
    let list = state.borrows.filter((b) => b.bookId && b.book)
    list = [...list].sort((a, b) => (a.borrowDate < b.borrowDate ? 1 : -1))
    if (status) list = list.filter((b) => b.status === status)
    return ok(res, list), true
  }

  if (p === '/api/user/borrows' && method === 'POST') {
    const u = requireAuth(req, res)
    if (!u) return true
    const body = await readBody(req)
    const b = findBook(String(body.bookId || ''))
    if (!b || b.status === 'OFF_SHELF') return fail(res, 2001, '图书不存在或已下架'), true
    if (state.borrows.some((x) => x.status === 'OVERDUE'))
      return fail(res, 2005, '您有逾期未还图书，请先归还'), true
    const borrowing = state.borrows.filter((x) => x.status === 'BORROWING')
    if (borrowing.length >= RULES.limit) return fail(res, 2003, `在借数量已达上限 ${RULES.limit} 本`), true
    if (borrowing.some((x) => x.bookId === b.id)) return fail(res, 2004, '这本书您已经借过了'), true
    if (b.stockBorrow <= 0)
      return fail(res, 2002, '可借库存为 0，您可以提交预约，到书后我们会通知您'), true
    b.stockBorrow -= 1
    const rec = {
      id: 'br' + ++state.idSeq,
      bookId: b.id,
      book: toBookVO(b),
      borrowDate: now(),
      dueDate: afterDays(RULES.borrowDays),
      renewCount: 0,
      status: 'BORROWING',
      fine: 0
    }
    state.borrows.push(rec)
    persist()
    return ok(res, {
      id: rec.id,
      bookId: rec.bookId,
      bookTitle: b.title,
      borrowDate: rec.borrowDate,
      dueDate: rec.dueDate,
      status: rec.status,
      fine: 0
    }), true
  }

  const borrowAction = p.match(/^\/api\/user\/borrows\/(\w+)\/(return|renew)$/)
  if (borrowAction && method === 'POST') {
    const u = requireAuth(req, res)
    if (!u) return true
    const rec = state.borrows.find((x) => x.id === borrowAction[1])
    if (!rec) return fail(res, 2001, '借阅记录不存在'), true
    const b = findBook(rec.bookId)
    if (borrowAction[2] === 'return') {
      if (rec.status !== 'BORROWING' && rec.status !== 'OVERDUE')
        return fail(res, 2007, '当前状态不可归还'), true
      rec.status = 'RETURNED'
      rec.returnDate = now()
      if (b) b.stockBorrow += 1
      persist()
      return ok(res, rec), true
    }
    if (rec.status === 'OVERDUE') return fail(res, 2006, '图书已逾期，不能续借'), true
    if (rec.renewCount >= RULES.renewCount) return fail(res, 2006, '续借次数已用完'), true
    rec.renewCount += 1
    rec.dueDate = afterDays(RULES.borrowDays + RULES.renewDays)
    persist()
    return ok(res, rec), true
  }

  // ---------- 预约 ----------
  if (p === '/api/user/reservations' && method === 'GET') {
    const u = requireAuth(req, res)
    if (!u) return true
    return ok(res, state.reservations), true
  }
  if (p === '/api/user/reservations' && method === 'POST') {
    const u = requireAuth(req, res)
    if (!u) return true
    const body = await readBody(req)
    const b = findBook(String(body.bookId || ''))
    if (!b) return fail(res, 2001, '图书不存在'), true
    const type = String(body.type || 'BORROW')
    if (type === 'BORROW' && b.stockBorrow > 0)
      return fail(res, 2008, '该书当前有可借库存，无需预约'), true
    if (type === 'PURCHASE' && b.stockSale > 0)
      return fail(res, 2008, '该书当前有可售库存，无需预约进货'), true
    const rec = {
      id: 'rs' + ++state.idSeq,
      bookId: b.id,
      type,
      status: 'WAITING',
      queueNo: state.reservations.filter((r) => r.bookId === b.id).length + 1,
      createTime: now(),
      book: toBookVO(b)
    }
    state.reservations.push(rec)
    persist()
    return ok(res, rec), true
  }
  const cancelRes = p.match(/^\/api\/user\/reservations\/(\w+)$/)
  if (cancelRes && method === 'PUT') {
    const u = requireAuth(req, res)
    if (!u) return true
    const rec = state.reservations.find((x) => x.id === cancelRes[1])
    if (!rec) return fail(res, 2001, '预约不存在'), true
    rec.status = 'CANCELLED'
    persist()
    return ok(res, rec), true
  }

  // ---------- 购物车 ----------
  if (p === '/api/user/cart' && method === 'GET') {
    const u = requireAuth(req, res)
    if (!u) return true
    return ok(res, state.cart[u.id] || []), true
  }
  if (p === '/api/user/cart/items' && method === 'POST') {
    const u = requireAuth(req, res)
    if (!u) return true
    const body = await readBody(req)
    const b = findBook(String(body.bookId || ''))
    if (!b || b.status === 'OFF_SHELF') return fail(res, 2001, '图书不存在或已下架'), true
    const qty = Number(body.quantity || 1)
    const cart = (state.cart[u.id] ||= [])
    const exist = cart.find((x) => x.bookId === b.id)
    if (exist) {
      if (exist.quantity + qty > b.stockSale) return fail(res, 3001, '可售库存不足'), true
      exist.quantity += qty
    } else {
      if (qty > b.stockSale) return fail(res, 3001, '可售库存不足'), true
      cart.push({ id: 'ci' + ++state.idSeq, bookId: b.id, quantity: qty, selected: true, book: toBookVO(b) })
    }
    persist()
    return ok(res, cart), true
  }
  const cartItemMatch = p.match(/^\/api\/user\/cart\/items\/(\w+)$/)
  if (cartItemMatch && (method === 'PUT' || method === 'DELETE')) {
    const u = requireAuth(req, res)
    if (!u) return true
    const cart = state.cart[u.id] || []
    const item = cart.find((x) => x.id === cartItemMatch[1])
    if (!item) return fail(res, 3002, '购物车条目不存在'), true
    if (method === 'DELETE') {
      state.cart[u.id] = cart.filter((x) => x.id !== item.id)
    } else {
      const body = await readBody(req)
      if (body.quantity !== undefined) item.quantity = Number(body.quantity)
      if (body.selected !== undefined) item.selected = Boolean(body.selected)
    }
    persist()
    return ok(res, state.cart[u.id]), true
  }

  // ---------- 订单 ----------
  if (p === '/api/user/orders' && method === 'GET') {
    const u = requireAuth(req, res)
    if (!u) return true
    const status = q.get('status')
    const page = Number(q.get('page') || 1)
    const pageSize = Number(q.get('pageSize') || 10)
    let list = [...state.orders].sort((a, b) => (a.createTime < b.createTime ? 1 : -1))
    if (status) list = list.filter((o) => o.status === status)
    return ok(res, paged(list, page, pageSize)), true
  }
  const orderIdMatch = p.match(/^\/api\/user\/orders\/(\w+)$/)
  if (orderIdMatch && method === 'GET') {
    const u = requireAuth(req, res)
    if (!u) return true
    const o = state.orders.find((x) => x.id === orderIdMatch[1])
    if (!o) return fail(res, 3003, '订单不存在'), true
    return ok(res, o), true
  }
  if (p === '/api/user/orders' && method === 'POST') {
    const u = requireAuth(req, res)
    if (!u) return true
    const body = await readBody(req)
    const cart = state.cart[u.id] || []
    let picked: { bookId: string; quantity: number }[] = []
    let fromCart: typeof cart = []
    if (Array.isArray(body.cartItemIds) && body.cartItemIds.length) {
      fromCart = cart.filter((x) => body.cartItemIds.includes(x.id) && x.selected)
      picked = fromCart.map((x) => ({ bookId: x.bookId, quantity: x.quantity }))
    } else if (Array.isArray(body.items)) {
      picked = body.items.map((x: { bookId: string; quantity: number }) => ({
        bookId: String(x.bookId),
        quantity: Number(x.quantity || 1)
      }))
    }
    if (!picked.length) return fail(res, 3001, '请先选择要结算的图书'), true
    // 重新查价 + 验库存
    for (const it of picked) {
      const b = findBook(it.bookId)
      if (!b) return fail(res, 2001, '图书不存在'), true
      if (it.quantity > b.stockSale) return fail(res, 3001, `《${b.title}》可售库存不足`), true
    }
    const d = new Date()
    const p2 = (n: number) => String(n).padStart(2, '0')
    const orderNo = `NO${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`
    const oid = 'od' + ++state.idSeq
    const items = picked.map((it, idx) => {
      const b = findBook(it.bookId)!
      b.stockSale -= it.quantity
      return {
        id: `oi${state.idSeq}-${idx}`,
        bookId: b.id,
        quantity: it.quantity,
        unitPrice: b.price,
        subtotal: +(b.price * it.quantity).toFixed(2),
        purchaseType: 'SALE' as const,
        book: toBookVO(b)
      }
    })
    const total = +items.reduce((s, it) => s + it.subtotal, 0).toFixed(2)
    const order = {
      id: oid,
      orderNo,
      items,
      totalAmount: total,
      payMethod: null,
      status: 'PENDING_PAY',
      createTime: now(),
      remark: String(body.remark || '')
    }
    state.orders.push(order)
    if (fromCart.length) state.cart[u.id] = cart.filter((x) => !fromCart.includes(x))
    persist()
    return ok(res, {
      orderId: oid,
      orderNo,
      totalAmount: total,
      status: 'PENDING_PAY',
      expireSeconds: 1800
    }), true
  }
  const orderAction = p.match(/^\/api\/user\/orders\/(\w+)\/(pay|cancel|confirm)$/)
  if (orderAction && method === 'POST') {
    const u = requireAuth(req, res)
    if (!u) return true
    const o = state.orders.find((x) => x.id === orderAction[1])
    if (!o) return fail(res, 3003, '订单不存在'), true
    const act = orderAction[2]
    if (act === 'pay') {
      if (o.status !== 'PENDING_PAY') return fail(res, 3004, '订单状态不可支付'), true
      const body = await readBody(req)
      o.status = 'PAID'
      o.payMethod = String(body.method || 'MOCK')
      o.payTime = now()
      o.transactionId = 'MOCK' + Date.now()
      persist()
      return ok(res, { payUrl: null, ...o }), true
    }
    if (act === 'cancel') {
      if (o.status !== 'PENDING_PAY') return fail(res, 3004, '仅待支付订单可取消'), true
      o.status = 'CANCELLED'
      for (const it of o.items) {
        const b = findBook(it.bookId)
        if (b) b.stockSale += it.quantity
      }
      persist()
      return ok(res, o), true
    }
    if (o.status !== 'SHIPPED') return fail(res, 3004, '仅已发货订单可确认收货'), true
    o.status = 'COMPLETED'
    persist()
    return ok(res, o), true
  }

  // ---------- 通知 ----------
  if (p === '/api/user/notifications' && method === 'GET') {
    const u = requireAuth(req, res)
    if (!u) return true
    const type = q.get('type')
    let list = state.notifications.map((n) => ({
      ...n,
      isRead: n.isRead || state.readNotifications.includes(n.id)
    }))
    if (type) list = list.filter((n) => n.type === type)
    const page = Number(q.get('page') || 1)
    const pageSize = Number(q.get('pageSize') || 20)
    return ok(res, paged(list, page, pageSize)), true
  }
  if (p === '/api/user/notifications/unread-count' && method === 'GET') {
    const u = requireAuth(req, res)
    if (!u) return true
    const count = state.notifications.filter(
      (n) => !n.isRead && !state.readNotifications.includes(n.id)
    ).length
    return ok(res, { count }), true
  }
  if (p === '/api/user/notifications/read-all' && method === 'PUT') {
    const u = requireAuth(req, res)
    if (!u) return true
    for (const n of state.notifications)
      if (!state.readNotifications.includes(n.id)) state.readNotifications.push(n.id)
    persist()
    return ok(res), true
  }
  const notifRead = p.match(/^\/api\/user\/notifications\/(\w+)\/read$/)
  if (notifRead && method === 'PUT') {
    const u = requireAuth(req, res)
    if (!u) return true
    if (!state.readNotifications.includes(notifRead[1]))
      state.readNotifications.push(notifRead[1])
    persist()
    return ok(res), true
  }

  // ---------- 画像 ----------
  if (p === '/api/user/portrait' && method === 'GET') {
    const u = requireAuth(req, res)
    if (!u) return true
    const myBorrows = state.borrows
    const catWeight = new Map<string, number>()
    for (const b of myBorrows) {
      const detail = findBook(b.bookId)
      if (detail) catWeight.set(detail.categoryId, (catWeight.get(detail.categoryId) || 0) + 1)
    }
    const totalSpent = state.orders
      .filter((o) => o.status === 'COMPLETED' || o.status === 'PAID' || o.status === 'SHIPPED')
      .reduce((s, o) => s + o.totalAmount, 0)
    return ok(res, {
      stage: u.stage || 'WORKPLACE',
      major: u.major || '软件工程',
      mbti: u.mbti || 'INTJ',
      goalTags: u.goalTags.length ? u.goalTags : ['求职', '编程进阶', '自我认知'],
      preferredCategories: [...catWeight.entries()].map(([cid, w]) => ({
        categoryId: cid,
        categoryName: categories.find((c) => c.id === cid)?.name || '',
        weight: w
      })),
      borrowCount: state.borrows.length,
      purchaseCount: state.orders.length,
      totalSpent,
      summary:
        '你是一位目标明确的成长型读者：阅读集中在技术精进与自我提升，借阅活跃度高，建议每月搭配一本人文类书籍平衡知识结构。'
    }), true
  }
  if (p === '/api/user/portrait' && method === 'PUT') {
    const u = requireAuth(req, res)
    if (!u) return true
    const body = await readBody(req)
    for (const k of ['mbti', 'major', 'stage', 'goalTags'] as const) {
      if (body[k] !== undefined) (u as Record<string, unknown>)[k] = body[k]
    }
    return ok(res, publicUser(u)), true
  }

  // ---------- AI ----------
  if (p === '/api/user/ai/sessions' && method === 'GET') {
    const u = requireAuth(req, res)
    if (!u) return true
    const sessions = (aiSessions.get(u.id) || []).map(({ messages: _m, ...s }) => {
      void _m
      return s
    })
    return ok(res, sessions), true
  }
  if (p === '/api/user/ai/sessions' && method === 'POST') {
    const u = requireAuth(req, res)
    if (!u) return true
    const body = await readBody(req)
    const session: AiSession = {
      id: 'ai' + ++state.idSeq,
      title: String(body.title || '新对话'),
      createTime: now(),
      updateTime: now(),
      messages: []
    }
    ;(aiSessions.get(u.id) || aiSessions.set(u.id, []).get(u.id)!).unshift(session)
    return ok(res, { id: session.id, title: session.title, createTime: session.createTime }), true
  }
  const aiMessages = p.match(/^\/api\/user\/ai\/sessions\/(\w+)\/messages$/)
  if (aiMessages && method === 'GET') {
    const u = requireAuth(req, res)
    if (!u) return true
    const s = (aiSessions.get(u.id) || []).find((x) => x.id === aiMessages[1])
    return ok(res, s ? s.messages : []), true
  }
  if (p === '/api/user/ai/chat' && method === 'POST') {
    const u = requireAuth(req, res)
    if (!u) return true
    const body = await readBody(req)
    const content = String(body.content || '')
    if (!content.trim()) return fail(res, 5001, '请输入你想问的内容'), true
    let sessions = aiSessions.get(u.id)
    if (!sessions) {
      sessions = []
      aiSessions.set(u.id, sessions)
    }
    let session = sessions[0]
    if (!session) {
      session = { id: 'ai' + ++state.idSeq, title: content.slice(0, 12), createTime: now(), updateTime: now(), messages: [] }
      sessions.unshift(session)
    }
    session.title = session.messages.length ? session.title : content.slice(0, 12)
    session.messages.push({
      id: 'm' + ++state.idSeq,
      role: 'user',
      content,
      createTime: now()
    })
    const ans = aiAnswer(content)
    const reply: ChatMessageVO = {
      id: 'm' + ++state.idSeq,
      role: 'assistant',
      content: ans.content,
      createTime: now(),
      books: ans.books
    }
    session.messages.push(reply)
    session.updateTime = now()
    return ok(res, { sessionId: session.id, content: ans.content, books: ans.books }), true
  }

  return false
}

// STAGE 标签映射（避免与前端枚举耦合，mock 内部自用）
const STAGE_LABEL_LABELS: Record<string, string> = {
  STUDENT: '在校学生',
  WORKPLACE: '职场进阶',
  TRANSITION: '转型过渡'
}
const STAGE_LABEL = {
  get(s: string) {
    return STAGE_LABEL_LABELS[s] || ''
  }
}

// ============================================================
// Vite 插件
// ============================================================
export function mockPlugin(): Plugin {
  return {
    name: 'sg-portal-mock',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        try {
          const url = new URL(req.url || '/', 'http://localhost')
          if (!url.pathname.startsWith('/api/')) return next()
          const handled = await handle(req, res, url)
          if (!handled) return next()
        } catch (err) {
          console.error('[sg-mock] error:', err)
          if (!res.headersSent) fail(res, 5000, 'Mock 服务异常')
        }
      })
    }
  }
}
