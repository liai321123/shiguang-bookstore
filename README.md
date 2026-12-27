# 拾光书店 · 图书借阅与销售系统

2026.9.26 – 2026.10.26，独立开发，与 AI 编程工具（Trae）协作从零搭建的前后端分离系统。项目未全部完成（门户端与交易域在建），本仓库如实保留开发过程与复盘。

## 技术栈

- 后端：Spring Boot、MyBatis-Plus、MySQL、JWT、Apache POI、Redis
- 前端：Vue（Admin 管理端 / Portal 门户端两个工程）
- 协作：需求拆解、约束性 Prompt、逐模块验收；接口契约先行

## 结构

- `shiguang-bookstore/` 后端（common / pojo / server 三模块）
- `shiguang-bookstore-admin/` 管理端前端
- `shiguang-bookstore-portal/` 门户端前端
- `docs/` 技术设计、接口手册与协作复盘

## 先读复盘

[协作复盘：从能跑到契约](https://liai321123.github.io/shiguang-bookstore/docs/%E5%8D%8F%E4%BD%9C%E5%A4%8D%E7%9B%98-%E4%BB%8E%E8%83%BD%E8%B7%91%E5%88%B0%E5%A5%91%E7%BA%A6.html) —— 一个月协作的因果链、10 笔技术债与偿还方式、23 个踩坑的成因归类。核心结论：契约不是参考，而是验收标准。

## 运行

后端需本地 MySQL 与 Redis；数据库账号密码通过环境变量 `DB_USERNAME` / `DB_PASSWORD` 注入，JWT 密钥通过 `JWT_SECRET` 注入。
