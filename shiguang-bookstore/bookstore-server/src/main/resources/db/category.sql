-- ============================================================
-- 时光书店 种子数据（book_data.sql）
-- 执行前提：先执行 schema.sql 建表
-- 内容：
--   1. category 表：10 个根分类（与图书数据集.xlsx 分类ID一一对应）
--   2. user 表：管理员账号（BCrypt 密文，明文为 admin123）
-- ============================================================

-- ------------------------------------------------------------
-- 1. category 表：10 个根分类
--    id 与 bookstore-server/data/图书数据集.xlsx "分类ID" 列严格对应
-- ------------------------------------------------------------
INSERT INTO `category` (`id`, `parent_id`, `name`, `sort`, `status`, `create_time`, `update_time`) VALUES
(1,  0, '文学',        1,  1, NOW(), NOW()),
(2,  0, '计算机科学',  2,  1, NOW(), NOW()),
(3,  0, '历史',        3,  1, NOW(), NOW()),
(4,  0, '哲学',        4,  1, NOW(), NOW()),
(5,  0, '经济管理',    5,  1, NOW(), NOW()),
(6,  0, '科普',        6,  1, NOW(), NOW()),
(7,  0, '心理学',      7,  1, NOW(), NOW()),
(8,  0, '艺术',        8,  1, NOW(), NOW()),
(9,  0, '教育学习',    9,  1, NOW(), NOW()),
(10, 0, '社会科学',   10,  1, NOW(), NOW());

-- 显式插入了 id=1..10，需将自增指针推到 11，避免后续插入主键冲突
ALTER TABLE `category` AUTO_INCREMENT = 11;


-- ------------------------------------------------------------
-- 2. user 表：管理员账号
--    登录名：admin
--    明文密码：admin123
--    密文由 Spring Security BCryptPasswordEncoder（cost=10）生成
--    ⚠️ 生产环境必须修改此密码！
-- ------------------------------------------------------------
INSERT INTO `user` (`username`, `password`, `nickname`, `role`, `status`, `create_time`, `update_time`)
VALUES (
  'admin',
  '$2a$10$2YlPDLnXhPLKANZzocawX.774cq3DeYvUcbq.t1bU2bx9gXFNfEKm',
  '店长',
  'ADMIN',
  'NORMAL',
  NOW(),
  NOW()
);
