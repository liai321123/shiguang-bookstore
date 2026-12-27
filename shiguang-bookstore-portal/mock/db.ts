// Mock 数据层：在真实 49 本图书基础上派生运营内容（榜单/书集/书单/评论/通知），
// 写操作（购物车/借阅/订单/预约/评论）保存在可变状态中并持久化到 node_modules/.cache。
import { BOOKS, CATEGORIES } from './books'
export { BOOKS }
import type {
  BookVO,
  BookDetailVO,
  BookSetVO,
  BookListVO,
  BannerVO,
  NoticeVO,
  RankItemVO,
  ShelfItemVO,
  ReviewVO,
  NotificationVO,
  UserVO,
  CartItemVO,
  BorrowVO,
  OrderVO,
  ReservationVO
} from '../src/types'
import fs from 'node:fs'
import path from 'node:path'

// ---------- 确定性随机 ----------
function mulberry(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ---------- 基础转换 ----------
const BOOK_FIELDS: (keyof BookVO)[] = [
  'id', 'isbn', 'title', 'author', 'publisher', 'publishYear',
  'categoryId', 'categoryName', 'tags', 'cover', 'price',
  'stockBorrow', 'stockSale', 'status', 'avgRating', 'reviewCount'
]

export function toBookVO(b: BookDetailVO): BookVO {
  const o = {} as BookVO
  for (const k of BOOK_FIELDS) (o as Record<string, unknown>)[k] = b[k]
  return o
}

export const allBooks = BOOKS
export const categories = CATEGORIES.map((c) => ({
  ...c,
  bookCount: BOOKS.filter((b) => b.categoryId === c.id && b.status === 'ON_SHELF').length
}))

export function findBook(id: string): BookDetailVO | undefined {
  return BOOKS.find((b) => b.id === id)
}

export function similarBooks(book: BookDetailVO, n = 6): BookVO[] {
  const sameCat = BOOKS.filter(
    (b) => b.id !== book.id && b.categoryId === book.categoryId && b.status === 'ON_SHELF'
  )
  const sameTag = BOOKS.filter(
    (b) =>
      b.id !== book.id &&
      b.categoryId !== book.categoryId &&
      b.tags.some((t) => book.tags.includes(t))
  )
  return [...sameCat, ...sameTag].slice(0, n).map(toBookVO)
}

// ---------- 热度与榜单 ----------
function hotOf(b: BookDetailVO): number {
  const rnd = mulberry(Number(b.id) * 131 + 7)()
  return Math.round(b.reviewCount * (0.6 + rnd * 0.9)) + b.stockBorrow * 3 + 20
}

export const HOT_MAP: Record<string, number> = Object.fromEntries(
  BOOKS.map((b) => [b.id, hotOf(b)])
)

function makeRank(type: 'BORROW' | 'SALE', n = 10): RankItemVO[] {
  const metric = (b: BookDetailVO): number => {
    const rnd = mulberry(Number(b.id) * (type === 'BORROW' ? 17 : 29) + 3)()
    if (type === 'BORROW') return HOT_MAP[b.id] * (0.85 + rnd * 0.3)
    return HOT_MAP[b.id] * (0.55 + rnd * 0.4) + b.stockSale * 12 + b.price * 0.2
  }
  return [...BOOKS]
    .filter((b) => b.status === 'ON_SHELF')
    .sort((a, b) => metric(b) - metric(a))
    .slice(0, n)
    .map((b, i) => ({
      rank: i + 1,
      bookId: b.id,
      hotCount: type === 'BORROW'
        ? Math.round(metric(b))
        : Math.round(metric(b) * 0.4),
      book: toBookVO(b)
    }))
}

export const borrowRank = makeRank('BORROW')
export const saleRank = makeRank('SALE')

// ---------- 书架 ----------
const REASONS = [
  '近 30 天被借阅最多',
  '读者评分 4.8 以上',
  '编辑本月重点推荐',
  '同领域读者都在读',
  '新书到店，先借先得'
]

export const hotShelf: ShelfItemVO[] = borrowRank
  .slice(0, 12)
  .map((r, i) => ({ ...r.book, shelfReason: REASONS[i % REASONS.length] }))

export const newShelf: ShelfItemVO[] = [...BOOKS]
  .filter((b) => b.status === 'ON_SHELF')
  .sort((a, b) => (a.purchaseDate < b.purchaseDate ? 1 : -1))
  .slice(0, 12)
  .map((b, i) => ({ ...toBookVO(b), shelfReason: i < 4 ? '本周新书到店' : '近期上新' }))

export const randomShelf: ShelfItemVO[] = (() => {
  const rnd = mulberry(20261017)
  return [...BOOKS]
    .filter((b) => b.status === 'ON_SHELF')
    .map((b) => ({ b, k: rnd() }))
    .sort((x, y) => x.k - y.k)
    .slice(0, 10)
    .map((x, i) => ({ ...toBookVO(x.b), shelfReason: REASONS[(i + 2) % REASONS.length] }))
})()

// ---------- 运营位：Banner / 公告 / 书摘 ----------
export const banners: BannerVO[] = [
  {
    id: '1',
    title: '以书为媒，遇见更好的自己',
    subtitle: '49 册精选好书 · 借阅低至 0.5 元/天 · 全场满 59 包邮',
    imageUrl: null,
    linkUrl: '/search?sort=sales',
    themeColor: '#B04A36',
    sort: 1
  },
  {
    id: '2',
    title: 'AI 选书官上线',
    subtitle: '说出你的困惑，让智能书童为你挑一本合适的书',
    imageUrl: null,
    linkUrl: '/ai/chat',
    themeColor: '#8C3726',
    sort: 2
  },
  {
    id: '3',
    title: '新书速递 · 十月到店',
    subtitle: '技术、文学、心理三大专区同步更新',
    imageUrl: null,
    linkUrl: '/search?sort=new',
    themeColor: '#A7854A',
    sort: 3
  }
]

export const notices: NoticeVO[] = [
  { id: '1', title: '国庆营业时间 9:00–18:00，线上借阅不受影响' },
  { id: '2', title: '借阅到期前 3 天将通过站内信提醒，请留意消息', linkUrl: '/user/messages' },
  { id: '3', title: '「以旧换新」活动开启：闲置好书可换购书金' },
  { id: '4', title: '客服热线 400-820-1024 · 服务时间 9:00–21:00' }
]

export const quotes = [
  { content: '书籍是在时代的波涛中航行的思想之船。', source: '—— 培根' },
  { content: '你如今的气质里，藏着你走过的路、读过的书。', source: '—— 三毛' },
  { content: '阅读是一座随身携带的避难所。', source: '—— 毛姆' },
  { content: '我读书越多，书籍就使我和世界越接近。', source: '—— 高尔基' }
]

// ---------- 书集 ----------
function pickByCategory(catId: string, n: number, keyword?: string): BookDetailVO[] {
  let pool = BOOKS.filter((b) => b.categoryId === catId && b.status === 'ON_SHELF')
  if (keyword) {
    const kw = pool.filter((b) => (b.title + b.tags.join()).includes(keyword))
    if (kw.length >= 3) pool = kw
  }
  return pool.slice(0, n)
}

function makeBookSet(
  id: string,
  name: string,
  description: string,
  tagStage: string,
  tagGoals: string[],
  picked: BookDetailVO[]
): BookSetVO {
  return {
    id,
    name,
    description,
    cover: picked[0]?.cover ?? '',
    tagStage,
    tagGoals,
    source: '官方编辑',
    items: picked.map((b, i) => ({
      bookId: b.id,
      book: toBookVO(b),
      reason: ['入门打底', '进阶必读', '实战提升', '视野拓展'][i % 4],
      sort: i + 1
    }))
  }
}

export const booksets: BookSetVO[] = [
  makeBookSet(
    '1',
    'Java 工程师进阶之路（8 册）',
    '从虚拟机原理到 Spring 生态，再到架构与面试，一套打通 Java 后端成长路径。',
    'WORKPLACE',
    ['求职', '编程进阶'],
    pickByCategory('2', 8, 'Java').length >= 4
      ? pickByCategory('2', 8, 'Java')
      : pickByCategory('2', 8)
  ),
  makeBookSet(
    '2',
    '认识自己：心理学入门（8 册）',
    '理解情绪、关系与认知偏差，是终身成长的第一课。',
    'STUDENT',
    ['自我认知', '情绪管理'],
    pickByCategory('7', 8)
  ),
  makeBookSet(
    '3',
    '写给大忙人的历史通识（8 册）',
    '以时间为轴，看清制度更替与人物命运，建立完整的历史坐标系。',
    'TRANSITION',
    ['人文素养', '通识'],
    pickByCategory('3', 8)
  )
]

// ---------- 用户书单 ----------
function makeBookList(
  id: string,
  name: string,
  description: string,
  userNickname: string,
  collectCount: number,
  picked: BookDetailVO[]
): BookListVO {
  return {
    id,
    name,
    description,
    cover: picked[0]?.cover ?? '',
    userId: '2001',
    userNickname,
    isPublic: true,
    collectCount,
    itemCount: picked.length,
    items: picked.map((b, i) => ({ bookId: b.id, book: toBookVO(b), note: '', sort: i + 1 }))
  }
}

export const booklists: BookListVO[] = [
  makeBookList('1', '豆瓣 9 分以上，读完后劲很大', '那些读完会让人愣神很久的高分作品。',
    '深夜读书人', 1286, BOOKS.filter((b) => b.avgRating >= 4.6).slice(0, 6)),
  makeBookList('2', '校招上岸 · 后端备战书单', '面经里反复出现的那几本，都在这了。',
    'offer来来来', 873, pickByCategory('2', 6)),
  makeBookList('3', '迷茫期自救指南', '低谷时给过我力量的书，也分享给你。',
    '小满', 2041, pickByCategory('7', 5).concat(pickByCategory('4', 2))),
  makeBookList('4', '一周一本 · 通勤轻阅读计划', '篇幅友好、好读不烧脑，地铁上就能看完。',
    '七点零九分', 564, (() => {
      const rnd = mulberry(88)
      return [...BOOKS].filter((b) => b.status === 'ON_SHELF')
        .map((b) => ({ b, k: rnd() })).sort((x, y) => x.k - y.k).slice(0, 6).map((x) => x.b)
    })())
]

// ---------- 评论种子 ----------
const REVIEWER_POOL = ['夜航船', '一盏台灯', '小满', '山间风', '七月不远', '纸上游', '阿豆', '慢半拍', '青柠', '老周']
const REVIEW_TEMPLATES: Record<string, string[]> = {
  '1': ['人物立得住，读到最后一章久久不能平静。', '叙事克制而有力量，值得二刷。', '翻译流畅，故事本身就很迷人。'],
  '2': ['原理讲得透彻，配合源码看收获很大。', '工作后再翻一遍，又有新的理解。', '实战章节非常接地气，推荐给所有后端同学。'],
  '3': ['史观新颖，史料也扎实，越读越入迷。', '大处着眼小处落笔，难得的好历史写作。'],
  '4': ['原典之外最好的入门读物之一，不绕弯子。', '逼着人重新思考“我为什么活着”。'],
  '5': ['案例都很经典，管理学入门不枯燥。', '框架清晰，做汇报时经常引用。'],
  '6': ['把复杂的科学问题讲得像故事一样。', '孩子和大人都适合读，插图也美。'],
  '7': ['看完对自己的情绪模式有了新觉察。', '不鸡汤，方法论可以直接用起来。'],
  '8': ['审美提升必看，图版印刷很有质感。', '从作品讲到时代，视野一下子打开了。'],
  '9': ['例题选得好，循序渐进，自学无压力。', '考前两周刷完，查漏补缺神器。'],
  '10': ['对理解当下社会很有帮助，角度冷静。', '田野材料丰富，读起来不费力气。']
}

export function seedReviews(): ReviewVO[] {
  const list: ReviewVO[] = []
  let rid = 1
  for (const b of BOOKS) {
    const rnd = mulberry(Number(b.id) * 37 + 5)
    const count = 2 + Math.floor(rnd() * 2)
    const pool = REVIEW_TEMPLATES[b.categoryId] || REVIEW_TEMPLATES['1']
    for (let i = 0; i < count; i++) {
      const days = Math.floor(rnd() * 200) + 1
      const d = new Date(2026, 9, 17)
      d.setDate(d.getDate() - days)
      const pad = (n: number) => String(n).padStart(2, '0')
      list.push({
        id: 'r' + rid++,
        bookId: b.id,
        userId: '2' + (100 + (rid % 900)),
        userNickname: REVIEWER_POOL[rid % REVIEWER_POOL.length],
        userAvatar: '',
        rating: Math.min(5, Math.max(3, Math.round(b.avgRating) + (rnd() > 0.6 ? 0 : 1))),
        content: pool[rid % pool.length],
        status: 'APPROVED',
        createTime:
          `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours() % 12 + 9)}:${pad(Math.floor(rnd() * 60))}:00`
      })
    }
  }
  return list
}

// ---------- 演示账号 ----------
export interface MockUser extends UserVO {
  password: string
}

export const demoUsers: MockUser[] = [
  {
    id: '1001',
    username: 'reader',
    password: 'reader123',
    nickname: '时光读者',
    avatar: '',
    phone: '138****6688',
    role: 'READER',
    status: 'NORMAL',
    mbti: 'INTJ',
    major: '软件工程',
    stage: 'WORKPLACE',
    goalTags: ['求职', '编程进阶', '自我认知'],
    tagsConfirmed: true
  },
  {
    id: '1',
    username: 'admin',
    password: 'admin123',
    nickname: '管理员',
    avatar: '',
    phone: '',
    role: 'ADMIN',
    status: 'NORMAL',
    goalTags: [],
    tagsConfirmed: false
  }
]

export function publicUser(u: MockUser): UserVO {
  const { password: _pw, ...rest } = u
  void _pw
  return rest
}

// ---------- 读者初始通知 ----------
export function seedNotifications(): NotificationVO[] {
  return [
    {
      id: 'n1',
      type: 'DUE',
      title: '借阅即将到期',
      content: '您借阅的《深入理解Java虚拟机》将于 3 天后到期，可在线续借一次。',
      isRead: false,
      createTime: '2026-10-16 09:20:00',
      linkUrl: '/user/borrows'
    },
    {
      id: 'n2',
      type: 'ARRIVAL',
      title: '预约图书已到店',
      content: '您预约的《人类简史》已到店，请在 3 日内到前台借阅。',
      isRead: false,
      createTime: '2026-10-15 16:05:00',
      linkUrl: '/user/borrows'
    },
    {
      id: 'n3',
      type: 'BOOKSET',
      title: '为你准备了新书集',
      content: '「Java 工程师进阶之路（8 册）」更新了，和你的求职目标很匹配。',
      isRead: true,
      createTime: '2026-10-12 11:00:00',
      linkUrl: '/'
    }
  ]
}

// ---------- 可变状态持久化 ----------
export interface MockState {
  extraReviews: ReviewVO[]
  cart: Record<string, CartItemVO[]>
  borrows: BorrowVO[]
  orders: OrderVO[]
  reservations: ReservationVO[]
  notifications: NotificationVO[]
  readNotifications: string[]
  idSeq: number
}

const CACHE_FILE = path.join(process.cwd(), 'node_modules', '.cache', 'sg-mock-state.json')

function mkBorrow(id: string, bookId: string, borrowDate: string, dueDate: string,
  status: 'BORROWING' | 'RETURNED' | 'OVERDUE', returnDate?: string): BorrowVO {
  const b = findBook(bookId)!
  return {
    id, bookId, book: toBookVO(b),
    borrowDate, dueDate, returnDate, renewCount: 0, status, fine: 0
  }
}

function freshState(): MockState {
  return {
    extraReviews: [],
    // 演示读者 reader(1001) 的初始购物车
    cart: {
      '1001': [
        { id: '501', bookId: '9', quantity: 1, selected: true, book: toBookVO(findBook('9')!) },
        { id: '502', bookId: '22', quantity: 2, selected: true, book: toBookVO(findBook('22')!) }
      ]
    },
    borrows: [
      mkBorrow('9001', '1', '2026-09-20 10:00:00', '2026-10-20 10:00:00', 'BORROWING'),
      mkBorrow('9002', '5', '2026-08-10 14:00:00', '2026-09-09 14:00:00', 'RETURNED', '2026-09-05 11:20:00')
    ],
    orders: [
      {
        id: '80001', orderNo: 'NO20261008110001', items: [{
          id: 'i1', bookId: '2', quantity: 1, unitPrice: findBook('2')!.price,
          subtotal: findBook('2')!.price, purchaseType: 'SALE', book: toBookVO(findBook('2')!)
        }],
        totalAmount: findBook('2')!.price, payMethod: 'MOCK', payTime: '2026-10-08 11:02:10',
        transactionId: 'MOCK1728361330', status: 'COMPLETED', createTime: '2026-10-08 11:00:01'
      },
      {
        id: '80002', orderNo: 'NO20261015093001', items: [{
          id: 'i2', bookId: '12', quantity: 1, unitPrice: findBook('12')!.price,
          subtotal: findBook('12')!.price, purchaseType: 'SALE', book: toBookVO(findBook('12')!)
        }],
        totalAmount: findBook('12')!.price, payMethod: 'MOCK', payTime: '2026-10-15 09:31:20',
        transactionId: 'MOCK1728956000', status: 'SHIPPED', createTime: '2026-10-15 09:30:00'
      },
      {
        id: '80003', orderNo: 'NO20261016151001', items: [{
          id: 'i3', bookId: '30', quantity: 1, unitPrice: findBook('30')!.price,
          subtotal: findBook('30')!.price, purchaseType: 'SALE', book: toBookVO(findBook('30')!)
        }],
        totalAmount: findBook('30')!.price, payMethod: null, status: 'PENDING_PAY',
        createTime: '2026-10-16 15:10:00'
      }
    ],
    reservations: [
      {
        id: '7001', bookId: '7', type: 'BORROW', status: 'WAITING', queueNo: 2,
        createTime: '2026-10-10 10:00:00', book: toBookVO(findBook('7')!)
      },
      {
        id: '7002', bookId: '14', type: 'PURCHASE', status: 'ARRIVED', queueNo: 1,
        createTime: '2026-10-06 16:20:00', expireTime: '2026-10-19 16:20:00',
        book: toBookVO(findBook('14')!)
      }
    ],
    notifications: seedNotifications(),
    readNotifications: [],
    idSeq: 9000
  }
}

export function loadState(): MockState {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8')) as MockState
    }
  } catch {
    // ignore
  }
  return freshState()
}

export function saveState(s: MockState): void {
  try {
    fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true })
    fs.writeFileSync(CACHE_FILE, JSON.stringify(s), 'utf-8')
  } catch {
    // ignore
  }
}
