-- =====================================================================
-- 时光书店 · 数据库初始化脚本（TDD v1.0 §5）
-- MySQL 8 / InnoDB / utf8mb4
-- 表清单 22 行（book_list 族 3 表、book_set 族 2 表），物理表 24 张
-- 约定：自增 BIGINT 主键；create_time/update_time；业务表 is_deleted；
--       金额 DECIMAL(10,2)；弱结构数据 JSON；软删唯一索引带 is_deleted；
--       关联只建索引不建物理外键（逻辑删除 + 应用层保证一致性）。
-- 可重复执行：CREATE TABLE IF NOT EXISTS / INSERT IGNORE。
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `shiguang_mall`
  DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE `shiguang_mall`;

-- ---------------------------------------------------------------------
-- 账户域
-- ---------------------------------------------------------------------

-- 5.3.1 user（读者 + 管理员，role 区分，含自填画像标签）
CREATE TABLE IF NOT EXISTS `user` (
  `id`              BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键',
  `username`        VARCHAR(50)  NOT NULL COMMENT '登录名',
  `password`        VARCHAR(100) NOT NULL COMMENT 'BCrypt 密文',
  `nickname`        VARCHAR(50)           DEFAULT NULL COMMENT '昵称',
  `avatar`          VARCHAR(255)          DEFAULT NULL COMMENT '头像 URL',
  `phone`           VARCHAR(20)           DEFAULT NULL COMMENT '手机号',
  `role`            VARCHAR(16)  NOT NULL DEFAULT 'READER' COMMENT 'READER/ADMIN',
  `status`          VARCHAR(16)  NOT NULL DEFAULT 'NORMAL' COMMENT 'NORMAL/BANNED',
  `mbti`            VARCHAR(8)            DEFAULT NULL COMMENT '人格标签（INTJ…）',
  `major`           VARCHAR(50)           DEFAULT NULL COMMENT '专业/职业标签',
  `stage`           VARCHAR(32)           DEFAULT NULL COMMENT 'STUDENT/WORKPLACE/TRANSITION',
  `goal_tags`       VARCHAR(200)          DEFAULT NULL COMMENT '目标标签，逗号分隔',
  `tags_confirmed`  TINYINT      NOT NULL DEFAULT 0 COMMENT '是否主动填写过标签',
  `last_login_time` DATETIME              DEFAULT NULL COMMENT '最近登录时间',
  `create_time`     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time`     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  `is_deleted`      TINYINT      NOT NULL DEFAULT 0 COMMENT '逻辑删除',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_username_deleted` (`username`, `is_deleted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户/管理员';

-- 5.3.10 user_portrait（系统计算的偏好画像，可被用户手动修正）
CREATE TABLE IF NOT EXISTS `user_portrait` (
  `id`                 BIGINT      NOT NULL AUTO_INCREMENT,
  `user_id`            BIGINT      NOT NULL COMMENT '用户 id',
  `prefer_categories`  JSON                 DEFAULT NULL COMMENT '偏好分类（JSON 数组）',
  `reading_pace`       VARCHAR(16)          DEFAULT NULL COMMENT '阅读节奏标签',
  `price_sensitivity`  VARCHAR(16)          DEFAULT NULL COMMENT '价格敏感度标签',
  `manual_override`    TINYINT     NOT NULL DEFAULT 0 COMMENT '是否用户手动修正',
  `create_time`        DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time`        DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户阅读画像';

-- 5.3.10 user_behavior_log（浏览/搜索/借/买/评分行为流水，按月可归档）
CREATE TABLE IF NOT EXISTS `user_behavior_log` (
  `id`          BIGINT       NOT NULL AUTO_INCREMENT,
  `user_id`     BIGINT       NOT NULL COMMENT '用户 id',
  `type`        VARCHAR(16)  NOT NULL COMMENT 'VIEW/SEARCH/BORROW/BUY/REVIEW',
  `target_id`   BIGINT                DEFAULT NULL COMMENT '行为目标 id（如图书 id）',
  `detail`      VARCHAR(255)          DEFAULT NULL COMMENT '附加详情（搜索词等）',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_time` (`user_id`, `create_time`),
  KEY `idx_type_time` (`type`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户行为流水';

-- ---------------------------------------------------------------------
-- 图书域
-- ---------------------------------------------------------------------

-- 5.3.2 category（分类树）
CREATE TABLE IF NOT EXISTS `category` (
  `id`          BIGINT      NOT NULL AUTO_INCREMENT,
  `parent_id`   BIGINT      NOT NULL DEFAULT 0 COMMENT '父分类 id，0=根',
  `name`        VARCHAR(50) NOT NULL COMMENT '分类名',
  `sort`        INT         NOT NULL DEFAULT 0 COMMENT '排序',
  `status`      TINYINT     NOT NULL DEFAULT 1 COMMENT '1 启用 0 停用',
  `create_time` DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `is_deleted`  TINYINT     NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_parent_id` (`parent_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='图书分类树';

-- 5.3.3 book（图书主表 + 双库存 + 预警阈值）
CREATE TABLE IF NOT EXISTS `book` (
  `id`                 BIGINT        NOT NULL AUTO_INCREMENT,
  `isbn`               VARCHAR(20)   NOT NULL COMMENT 'ISBN',
  `title`              VARCHAR(200)  NOT NULL COMMENT '书名',
  `author`             VARCHAR(100)           DEFAULT NULL COMMENT '作者',
  `publisher`          VARCHAR(100)           DEFAULT NULL COMMENT '出版社',
  `publish_year`       INT                    DEFAULT NULL COMMENT '出版年份（健康度新鲜度）',
  `category_id`        BIGINT       NOT NULL DEFAULT 0 COMMENT '分类 id',
  `tags`               VARCHAR(255)           DEFAULT NULL COMMENT '内容标签，逗号分隔',
  `cover`              VARCHAR(255)           DEFAULT NULL COMMENT '封面 URL',
  `description`        TEXT                   DEFAULT NULL COMMENT '简介',
  `catalog`            TEXT                   DEFAULT NULL COMMENT '目录',
  `trial_content`      TEXT                   DEFAULT NULL COMMENT '试读章节（M2）',
  `price`              DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '售价（元）',
  `stock_borrow`       INT           NOT NULL DEFAULT 0 COMMENT '可借库存（借/还只动它）',
  `stock_sale`         INT           NOT NULL DEFAULT 0 COMMENT '可售库存（下单/入库只动它）',
  `warning_threshold`  INT           NOT NULL DEFAULT 5 COMMENT '库存预警阈值',
  `purchase_date`      DATETIME               DEFAULT NULL COMMENT '本店入库时间（新书排序）',
  `status`             VARCHAR(16)   NOT NULL DEFAULT 'ON_SHELF' COMMENT 'ON_SHELF/OFF_SHELF',
  `avg_rating`         DECIMAL(2,1)  NOT NULL DEFAULT 0.0 COMMENT '冗余均分 0-5',
  `review_count`       INT           NOT NULL DEFAULT 0 COMMENT '冗余评论数',
  `create_time`        DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time`        DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `is_deleted`         TINYINT       NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_isbn_deleted` (`isbn`, `is_deleted`),
  KEY `idx_category_status` (`category_id`, `status`),
  KEY `idx_status_stock_borrow` (`status`, `stock_borrow`),
  KEY `idx_status_stock_sale` (`status`, `stock_sale`),
  KEY `idx_purchase_date` (`purchase_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='图书';

-- ---------------------------------------------------------------------
-- 借还域
-- ---------------------------------------------------------------------

-- 5.3.4 borrow_record（借出/归还/续借/逾期/罚金）
CREATE TABLE IF NOT EXISTS `borrow_record` (
  `id`           BIGINT        NOT NULL AUTO_INCREMENT,
  `user_id`      BIGINT        NOT NULL COMMENT '读者 id',
  `book_id`      BIGINT        NOT NULL COMMENT '图书 id',
  `borrow_date`  DATE          NOT NULL COMMENT '借出日期',
  `due_date`     DATE          NOT NULL COMMENT '应还日期',
  `return_date`  DATE                   DEFAULT NULL COMMENT '实际归还日期',
  `renew_count`  INT           NOT NULL DEFAULT 0 COMMENT '已续借次数',
  `status`       VARCHAR(16)   NOT NULL DEFAULT 'BORROWING' COMMENT 'BORROWING/RETURNED/OVERDUE',
  `fine`         DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '罚金（元）',
  `create_time`  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time`  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_status` (`user_id`, `status`),
  KEY `idx_book_id` (`book_id`),
  KEY `idx_due_date` (`due_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='借阅记录';

-- 5.3.5 reservation（预约借书 / 售罄预约进货）
CREATE TABLE IF NOT EXISTS `reservation` (
  `id`           BIGINT       NOT NULL AUTO_INCREMENT,
  `user_id`      BIGINT       NOT NULL COMMENT '读者 id',
  `book_id`      BIGINT       NOT NULL COMMENT '图书 id',
  `type`         VARCHAR(16)  NOT NULL COMMENT 'BORROW/PURCHASE',
  `status`       VARCHAR(16)  NOT NULL DEFAULT 'WAITING' COMMENT 'WAITING/ARRIVED/DONE/CANCELED/EXPIRED',
  `queue_no`     INT                   DEFAULT NULL COMMENT '排队序号',
  `expire_time`  DATETIME              DEFAULT NULL COMMENT '预约失效时间',
  `create_time`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_book_status_queue` (`book_id`, `status`, `queue_no`),
  KEY `idx_user_status` (`user_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='预约记录';

-- ---------------------------------------------------------------------
-- 交易域
-- ---------------------------------------------------------------------

-- 5.3.6 cart_item（购物车）
CREATE TABLE IF NOT EXISTS `cart_item` (
  `id`          BIGINT   NOT NULL AUTO_INCREMENT,
  `user_id`     BIGINT   NOT NULL COMMENT '读者 id',
  `book_id`     BIGINT   NOT NULL COMMENT '图书 id',
  `quantity`    INT      NOT NULL DEFAULT 1 COMMENT '数量',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_book` (`user_id`, `book_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='购物车项';

-- 5.3.6 order_info（订单主表）
CREATE TABLE IF NOT EXISTS `order_info` (
  `id`             BIGINT        NOT NULL AUTO_INCREMENT,
  `order_no`       VARCHAR(32)   NOT NULL COMMENT '订单号',
  `user_id`        BIGINT        NOT NULL COMMENT '读者 id',
  `total_amount`   DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '订单总额',
  `pay_amount`     DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '实付金额',
  `status`         VARCHAR(16)   NOT NULL DEFAULT 'PENDING_PAY' COMMENT 'PENDING_PAY/PAID/SHIPPED/COMPLETED/CANCELED',
  `pay_method`     VARCHAR(16)            DEFAULT 'MOCK' COMMENT 'MOCK/WECHAT/ALIPAY',
  `transaction_id` VARCHAR(64)            DEFAULT NULL COMMENT '第三方交易流水号',
  `pay_time`       DATETIME               DEFAULT NULL COMMENT '支付时间',
  `ship_time`      DATETIME               DEFAULT NULL COMMENT '发货时间',
  `complete_time`  DATETIME               DEFAULT NULL COMMENT '完成时间',
  `cancel_time`    DATETIME               DEFAULT NULL COMMENT '取消时间',
  `cancel_reason`  VARCHAR(255)           DEFAULT NULL COMMENT '取消原因',
  `remark`         VARCHAR(255)           DEFAULT NULL COMMENT '备注',
  `create_time`    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time`    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_order_no` (`order_no`),
  KEY `idx_user_status_time` (`user_id`, `status`, `create_time`),
  KEY `idx_status_time` (`status`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='订单主表';

-- 5.3.6 order_item（订单明细，价格/书名快照）
CREATE TABLE IF NOT EXISTS `order_item` (
  `id`             BIGINT        NOT NULL AUTO_INCREMENT,
  `order_id`       BIGINT        NOT NULL COMMENT '订单 id',
  `book_id`        BIGINT        NOT NULL COMMENT '图书 id',
  `title_snapshot` VARCHAR(200)  NOT NULL COMMENT '书名快照',
  `cover_snapshot` VARCHAR(255)           DEFAULT NULL COMMENT '封面快照',
  `price_snapshot` DECIMAL(10,2) NOT NULL COMMENT '下单单价快照',
  `quantity`       INT           NOT NULL DEFAULT 1 COMMENT '数量',
  `create_time`    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_order_id` (`order_id`),
  KEY `idx_book_id` (`book_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='订单明细';

-- ---------------------------------------------------------------------
-- 库存/采购域
-- ---------------------------------------------------------------------

-- 5.3.7 supplier（供应商）
CREATE TABLE IF NOT EXISTS `supplier` (
  `id`          BIGINT       NOT NULL AUTO_INCREMENT,
  `name`        VARCHAR(100) NOT NULL COMMENT '供应商名称',
  `contact`     VARCHAR(50)           DEFAULT NULL COMMENT '联系人',
  `phone`       VARCHAR(20)           DEFAULT NULL COMMENT '联系电话',
  `address`     VARCHAR(255)          DEFAULT NULL COMMENT '联系地址',
  `remark`      VARCHAR(255)          DEFAULT NULL COMMENT '备注',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `is_deleted`  TINYINT      NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='供应商';

-- 5.3.7 purchase（采购入库/退货单）
CREATE TABLE IF NOT EXISTS `purchase` (
  `id`           BIGINT        NOT NULL AUTO_INCREMENT,
  `purchase_no`  VARCHAR(32)   NOT NULL COMMENT '采购单号',
  `book_id`      BIGINT        NOT NULL COMMENT '图书 id',
  `supplier_id`  BIGINT        NOT NULL COMMENT '供应商 id',
  `stock_type`   VARCHAR(16)   NOT NULL COMMENT 'BORROW 可借/SALE 可售',
  `quantity`     INT           NOT NULL COMMENT '数量（退货也记正数）',
  `unit_price`   DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '单价',
  `total_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '总金额',
  `type`         VARCHAR(16)   NOT NULL DEFAULT 'IN' COMMENT 'IN 入库/OUT 退货',
  `operator_id`  BIGINT                 DEFAULT NULL COMMENT '操作管理员 id',
  `remark`       VARCHAR(255)           DEFAULT NULL COMMENT '备注',
  `create_time`  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_purchase_no` (`purchase_no`),
  KEY `idx_book_id` (`book_id`),
  KEY `idx_supplier_id` (`supplier_id`),
  KEY `idx_type_time` (`type`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='采购单';

-- ---------------------------------------------------------------------
-- 内容域
-- ---------------------------------------------------------------------

-- 5.3.8 review（评分 + 评论 + 审核状态，一人一评可改）
CREATE TABLE IF NOT EXISTS `review` (
  `id`           BIGINT        NOT NULL AUTO_INCREMENT,
  `user_id`      BIGINT        NOT NULL COMMENT '读者 id',
  `book_id`      BIGINT        NOT NULL COMMENT '图书 id',
  `rating`       TINYINT       NOT NULL COMMENT '评分 1-5',
  `content`      VARCHAR(1000)          DEFAULT NULL COMMENT '评论内容',
  `status`       VARCHAR(16)   NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING/APPROVED/REJECTED',
  `audit_remark` VARCHAR(255)           DEFAULT NULL COMMENT '审核备注',
  `create_time`  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time`  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_book` (`user_id`, `book_id`),
  KEY `idx_book_status` (`book_id`, `status`),
  KEY `idx_status_time` (`status`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='图书评论';

-- 5.3.9 book_list（读者书单）
CREATE TABLE IF NOT EXISTS `book_list` (
  `id`            BIGINT       NOT NULL AUTO_INCREMENT,
  `user_id`       BIGINT       NOT NULL COMMENT '创建者 id',
  `name`          VARCHAR(100) NOT NULL COMMENT '书单名',
  `description`   VARCHAR(500)          DEFAULT NULL COMMENT '书单描述',
  `cover`         VARCHAR(255)          DEFAULT NULL COMMENT '封面 URL',
  `is_public`     TINYINT      NOT NULL DEFAULT 0 COMMENT '是否公开',
  `collect_count` INT          NOT NULL DEFAULT 0 COMMENT '冗余收藏数',
  `create_time`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `is_deleted`    TINYINT      NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_public_time` (`is_public`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='读者书单';

-- 5.3.9 book_list_item（书单明细）
CREATE TABLE IF NOT EXISTS `book_list_item` (
  `id`          BIGINT   NOT NULL AUTO_INCREMENT,
  `list_id`     BIGINT   NOT NULL COMMENT '书单 id',
  `book_id`     BIGINT   NOT NULL COMMENT '图书 id',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_list_book` (`list_id`, `book_id`),
  KEY `idx_book_id` (`book_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='书单明细';

-- 5.3.9 book_list_collect（书单收藏）
CREATE TABLE IF NOT EXISTS `book_list_collect` (
  `id`          BIGINT   NOT NULL AUTO_INCREMENT,
  `list_id`     BIGINT   NOT NULL COMMENT '书单 id',
  `user_id`     BIGINT   NOT NULL COMMENT '收藏者 id',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_list_user` (`list_id`, `user_id`),
  KEY `idx_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='书单收藏';

-- ---------------------------------------------------------------------
-- AI 域
-- ---------------------------------------------------------------------

-- 5.3.9 book_set（智能书集）
CREATE TABLE IF NOT EXISTS `book_set` (
  `id`          BIGINT       NOT NULL AUTO_INCREMENT,
  `name`        VARCHAR(100) NOT NULL COMMENT '书集名',
  `description` VARCHAR(500)          DEFAULT NULL COMMENT '书集描述',
  `cover`       VARCHAR(255)          DEFAULT NULL COMMENT '封面 URL',
  `tag_mbti`    VARCHAR(8)            DEFAULT NULL COMMENT 'MBTI 标签',
  `tag_major`   VARCHAR(50)           DEFAULT NULL COMMENT '专业/职业标签',
  `tag_stage`   VARCHAR(32)           DEFAULT NULL COMMENT '人生阶段标签',
  `tag_goals`   VARCHAR(200)          DEFAULT NULL COMMENT '目标标签，逗号分隔',
  `source`      VARCHAR(16)  NOT NULL DEFAULT 'AI' COMMENT 'AI/SYSTEM',
  `status`      VARCHAR(16)  NOT NULL DEFAULT 'ON_SHELF' COMMENT 'ON_SHELF/OFF_SHELF',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `is_deleted`  TINYINT      NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_tag_mbti` (`tag_mbti`),
  KEY `idx_tag_stage` (`tag_stage`),
  KEY `idx_status_time` (`status`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='智能书集';

-- 5.3.9 book_set_item（智能书集明细，含每本推荐语）
CREATE TABLE IF NOT EXISTS `book_set_item` (
  `id`          BIGINT       NOT NULL AUTO_INCREMENT,
  `set_id`      BIGINT       NOT NULL COMMENT '书集 id',
  `book_id`     BIGINT       NOT NULL COMMENT '图书 id',
  `reason`      VARCHAR(255)          DEFAULT NULL COMMENT '为什么推荐给你',
  `sort`        INT          NOT NULL DEFAULT 0 COMMENT '排序',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_set_book` (`set_id`, `book_id`),
  KEY `idx_book_id` (`book_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='智能书集明细';

-- 5.3.10 ai_chat_session（AI 会话）
CREATE TABLE IF NOT EXISTS `ai_chat_session` (
  `id`          BIGINT       NOT NULL AUTO_INCREMENT,
  `user_id`     BIGINT       NOT NULL COMMENT '读者 id',
  `title`       VARCHAR(100)          DEFAULT NULL COMMENT '会话标题',
  `last_time`   DATETIME              DEFAULT NULL COMMENT '最近消息时间',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_last` (`user_id`, `last_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='AI 会话';

-- 5.3.10 ai_chat_message（AI 消息）
CREATE TABLE IF NOT EXISTS `ai_chat_message` (
  `id`          BIGINT       NOT NULL AUTO_INCREMENT,
  `session_id`  BIGINT       NOT NULL COMMENT '会话 id',
  `role`        VARCHAR(16)  NOT NULL COMMENT 'USER/ASSISTANT',
  `content`     TEXT         NOT NULL COMMENT '消息内容',
  `book_ids`    VARCHAR(500)          DEFAULT NULL COMMENT '服务端校验通过的在库图书 id，逗号分隔',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_session_id` (`session_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='AI 消息';

-- 5.3.10 ai_report（健康度报告，JSON 存全量结果）
CREATE TABLE IF NOT EXISTS `ai_report` (
  `id`          BIGINT      NOT NULL AUTO_INCREMENT,
  `type`        VARCHAR(16) NOT NULL DEFAULT 'HEALTH' COMMENT '报告类型，当前 HEALTH',
  `score`       INT                  DEFAULT NULL COMMENT '综合评分',
  `content`     JSON                 DEFAULT NULL COMMENT '报告全量结果',
  `week_start`  DATE                 DEFAULT NULL COMMENT '统计周起始',
  `week_end`    DATE                 DEFAULT NULL COMMENT '统计周结束',
  `create_time` DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_type_week` (`type`, `week_start`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='AI 报告';

-- ---------------------------------------------------------------------
-- 消息 / 系统域
-- ---------------------------------------------------------------------

-- 5.3.11 notification（站内通知）
CREATE TABLE IF NOT EXISTS `notification` (
  `id`          BIGINT       NOT NULL AUTO_INCREMENT,
  `user_id`     BIGINT       NOT NULL COMMENT '接收读者 id',
  `type`        VARCHAR(16)  NOT NULL COMMENT 'DUE/ARRIVAL/BOOKSET/SYSTEM',
  `title`       VARCHAR(100) NOT NULL COMMENT '标题',
  `content`     VARCHAR(500)          DEFAULT NULL COMMENT '内容',
  `biz_id`      BIGINT                DEFAULT NULL COMMENT '关联业务 id',
  `is_read`     TINYINT      NOT NULL DEFAULT 0 COMMENT '是否已读',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_read_time` (`user_id`, `is_read`, `create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='站内通知';

-- 5.3.11 banner（主页运营位，M2 用 M1 建表）
CREATE TABLE IF NOT EXISTS `banner` (
  `id`          BIGINT       NOT NULL AUTO_INCREMENT,
  `image_url`   VARCHAR(255) NOT NULL COMMENT '图片 URL',
  `link_title`  VARCHAR(100)          DEFAULT NULL COMMENT '链接文案',
  `link_url`    VARCHAR(255)          DEFAULT NULL COMMENT '跳转地址',
  `sort`        INT          NOT NULL DEFAULT 0 COMMENT '排序',
  `status`      TINYINT      NOT NULL DEFAULT 1 COMMENT '1 上架 0 下架',
  `start_time`  DATETIME              DEFAULT NULL COMMENT '生效开始',
  `end_time`    DATETIME              DEFAULT NULL COMMENT '生效结束',
  `create_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `is_deleted`  TINYINT      NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_status_sort` (`status`, `sort`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='主页运营位';

-- 5.3.11 sys_config（可配置项：借阅上限、借期、日罚金等）
CREATE TABLE IF NOT EXISTS `sys_config` (
  `id`           BIGINT       NOT NULL AUTO_INCREMENT,
  `config_key`   VARCHAR(64)  NOT NULL COMMENT '配置键',
  `config_value` VARCHAR(255) NOT NULL COMMENT '配置值',
  `remark`       VARCHAR(255)          DEFAULT NULL COMMENT '说明',
  `create_time`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `update_time`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_config_key` (`config_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='系统配置';

-- ---------------------------------------------------------------------
-- 初始数据：借阅规则（TDD §5.3.4）
-- ---------------------------------------------------------------------
INSERT IGNORE INTO `sys_config` (`config_key`, `config_value`, `remark`) VALUES
  ('borrow.limit',           '5',    '每读者在借上限（本）'),
  ('borrow.days',            '30',   '基础借期（天）'),
  ('borrow.renewDays',       '15',   '每次续借延长（天）'),
  ('borrow.finePerDay',      '0.50', '逾期日罚金（元/天）'),
  ('borrow.remindBeforeDays','3',    '到期前提醒（天）');
