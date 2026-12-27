# Vite 解决跨域问题

> 适用工程：shiguang-bookstore-admin（5174）、shiguang-bookstore-portal（5173）
> 后端：shiguang-bookstore（Spring Boot，8080）

---

## 一、先搞懂：什么是跨域？

浏览器有一条**同源策略（Same-Origin Policy）**安全规则：

> 只有「协议 + 域名 + 端口」三者完全相同，才叫同源；不同源的页面默认不允许用 JS 向对方发请求拿数据。

| 页面地址 | 请求地址 | 是否同源 |
|---|---|---|
| http://localhost:5174 | http://localhost:5174/api/x | ✅ 同源 |
| http://localhost:5174 | http://localhost:**8080**/api/x | ❌ 端口不同 → **跨域** |
| http://localhost:5174 | https://localhost:8080/api/x | ❌ 协议不同 → 跨域 |

本项目开发时：

- 前端 Vite 跑在 **5174**（admin）/ **5173**（portal）
- 后端 Spring Boot 跑在 **8080**

如果前端直接请求 `http://localhost:8080/api/auth/login`，浏览器就会报跨域错误（CORS error），请求被拦。

---

## 二、解决跨域的两种主流思路

| 方案 | 做法 | 谁来做 | 开发期推荐度 |
|---|---|---|---|
| **后端 CORS** | 后端响应头加 `Access-Control-Allow-Origin`，浏览器放行 | 后端 | ⭐⭐⭐ |
| **开发服务器代理（Proxy）** | 让前端服务器在中间"转发"请求，浏览器以为同源 | 前端 | ⭐⭐⭐⭐⭐ |

本项目开发期采用 **Vite Proxy 代理方案**：不让浏览器直接找 8080，而是先找 5174，由 Vite 开发服务器偷偷转发给 8080。

> 后端也配了一份 CORS（`CorsConfig.java`）作为兜底，用于浏览器直连 8080 调试和生产环境，但开发期主要靠 Proxy。

---

## 三、核心原理：Vite 在中间当"传话人"

```
  浏览器 (5174)
      │
      │  ① 发请求  http://localhost:5174/api/auth/login
      │     浏览器一看：5174 → 5174，同源！不拦截 ✅
      ▼
  Vite 开发服务器 (5174)
      │
      │  ② 发现 URL 以 /api 开头，命中代理规则
      │     把请求转发到  http://localhost:8080/api/auth/login
      │     （path 原样保留，请求体、请求头、token 全部透传）
      ▼
  Spring Boot 后端 (8080)
      │
      │  ③ 处理请求，返回响应
      ▼
  Vite 开发服务器
      │
      │  ④ 把后端响应原样回传给浏览器
      ▼
  浏览器
        收到的是 5174 的响应，同源，顺利拿到数据 ✅
```

**关键点：浏览器从头到尾都以为自己在跟 5174 说话**，跨域被 Vite 在服务端这一层悄悄消解了。

服务器与服务器之间转发请求**不受浏览器同源策略限制**——同源策略只管浏览器。

---

## 四、本项目的配置

文件：`shiguang-bookstore-admin/vite.config.ts`

```ts
server: {
  port: 5174,
  proxy: {
    // 只要请求路径以 /api 开头，就走代理
    '/api': {
      target: 'http://localhost:8080', // 转发到后端
      changeOrigin: true               // 修改请求头里的 Host，伪装成直连 8080
      // 没有配置 rewrite → 路径 /api/xxx 原样保留
    }
  }
}
```

portal 工程配置完全一样，只是端口为 5173。

### 配置项逐个解释

| 配置项 | 含义 | 本项目为什么这么设 |
|---|---|---|
| `'/api'` | 匹配规则，路径以此开头的请求才代理 | TDD §6.2 规定后端接口统一 `/api` 前缀 |
| `target` | 转发目标地址 | 后端本地服务 `http://localhost:8080` |
| `changeOrigin: true` | 转发时把请求头 Host 改成 target 的地址 | 避免后端按 Host 做虚拟主机/校验时拒绝请求 |
| `rewrite` | 转发前重写路径 | **不配置**，因为需要保留 `/api` 前缀，后端就是 `/api/...` |

### 什么时候需要 rewrite？

如果后端接口没有 `/api` 前缀（比如直接是 `/auth/login`），才需要剥掉前缀：

```ts
'/api': {
  target: 'http://localhost:8080',
  changeOrigin: true,
  rewrite: (path) => path.replace(/^\/api/, '') // /api/auth/login → /auth/login
}
```

本项目**不要加 rewrite**，加了反而会 404。

---

## 五、一个请求的完整追踪（以登录为例）

代码：`src/api/request/auth.ts`

```ts
login(data) {
  return http.post('/api/auth/login', data)
}
```

| 步骤 | 环节 | URL / 值 |
|---|---|---|
| 1 | axios 的 path | `/api/auth/login` |
| 2 | baseURL（环境变量 `VITE_API_BASE_URL`） | `''`（空） |
| 3 | 拼接后发出的请求 | `http://localhost:5174/api/auth/login` |
| 4 | Vite proxy 命中 `/api` 规则 | 转发 |
| 5 | 后端实际收到 | `http://localhost:8080/api/auth/login` |

---

## 六、踩坑记录：URL 出现 `/api/api/...` 重复前缀

### 现象

请求地址变成 `http://localhost:5174/api/api/auth/login`，后端 404。

### 原因

`.env` 里把 axios 的 baseURL 配成了 `/api`，而每个接口 path 又自带 `/api`：

```
baseURL:        /api
path:           /api/auth/login
拼接结果:        /api + /api/auth/login = /api/api/auth/login  ❌
```

### 理解两个 "/api" 的角色（容易混淆）

- axios 的 **baseURL 不需要带 `/api`**，因为 path 里已经带了；
- `/api` 前缀真正的作用是**触发 Vite proxy 的匹配规则**，path 里带一次就够了。

### 修复

`.env.development` / `.env.production` 中：

```bash
# 错误：与 path 中的 /api 重复
# VITE_API_BASE_URL=/api

# 正确：留空，让 path 自带的 /api 去匹配 proxy
VITE_API_BASE_URL=
```

修复后：`'' + /api/auth/login = /api/auth/login` ✅

---

## 七、如何验证代理是否生效？

1. 启动后端（8080）和前端（5174）
2. 浏览器 F12 打开 DevTools → **Network** 面板
3. 触发登录，观察该请求：

| 现象 | 说明 |
|---|---|
| 请求 URL 是 `localhost:5174/api/...`，正常返回 | ✅ Proxy 生效 |
| 返回 **404** | ✅ 代理通了，但后端还没实现该接口（路径问题已解决，是接口缺失） |
| 控制台报 **CORS / 跨域错误** | ❌ 代理没生效，检查 vite.config.ts 是否保存、dev 是否重启 |
| 请求 URL 直接是 `localhost:8080/...` 并报跨域 | ❌ 代码里写死了完整后端地址，应改为 `/api/...` 相对路径 |

> 修改 `vite.config.ts` 或 `.env` 后，**必须重启 `npm run dev`** 才会生效。

---

## 八、重要：生产环境 Proxy 会失效！

`vite.config.ts` 的 proxy **只在 `npm run dev`（开发服务器）时存在**。

执行 `npm run build` 后产物是纯静态文件（HTML/JS/CSS），部署到 Nginx 上时根本没有 Vite 开发服务器这一层，代理规则随之消失。

生产环境的两种应对方式（TDD §11.5 采用第一种）：

**方式 A：Nginx 反向代理（推荐，与开发期思路一致）**

```nginx
server {
    listen 80;
    server_name admin.shiguang.com;

    # 静态前端资源
    location / {
        root /usr/share/nginx/html/admin;
        try_files $uri $uri/ /index.html;   # 配合前端 history 路由
    }

    # /api 请求转发给后端服务（等价于 Vite proxy）
    location /api/ {
        proxy_pass http://后端服务地址:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

**方式 B：后端开启 CORS**

即本项目已配置的 `CorsConfig.java`，后端响应 `Access-Control-Allow-Origin` 等头，浏览器直接放行。

---

## 九、一句话总结

> 开发期让前端只请求同源的 5174（路径带 `/api`），由 Vite proxy 透明转发到后端 8080，浏览器感知不到跨域；生产期用 Nginx 扮演同样的转发角色。
