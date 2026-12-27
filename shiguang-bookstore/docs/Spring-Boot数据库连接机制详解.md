# Spring Boot 连接数据库机制详解

> 适用项目：shiguang-mall（Spring Boot 4.x + MyBatis + Druid + MySQL）
> 目标读者：刚接触 Spring 后端、想搞清楚"配置完 yml 就能连库"背后原理的同学
> 配套代码：`mall-server` 模块

---

## 目录

1. [概述](#1-概述)
2. [核心配置文件解析](#2-核心配置文件解析)
3. [连接链路：四层模型](#3-连接链路四层模型)
   - 3.1 [JDBC 驱动层](#31-jdbc-驱动层最底层)
   - 3.2 [连接池层 DataSource](#32-连接池层datasource)
   - 3.3 [MyBatis 映射层](#33-mybatis-映射层)
   - 3.4 [业务调用链](#34-业务调用链)
4. [一次请求的完整时序](#4-一次请求的完整时序)
5. [自动配置原理](#5-自动配置原理)
6. [常见配置项速查](#6-常见配置项速查)
7. [学习要点与延伸](#7-学习要点与延伸)
8. [排错指引](#8-排错指引)

---

## 1. 概述

在原生 JDBC 时代，连数据库要手写一大坨代码：

```java
Class.forName("com.mysql.cj.jdbc.Driver");
Connection conn = DriverManager.getConnection(url, user, password);
Statement stmt = conn.createStatement();
ResultSet rs = stmt.executeQuery("select * from user where id=1");
while (rs.next()) {
    Long id = rs.getLong("id");
    String name = rs.getString("name");
    // 手动封装成对象...
}
// 还要手动关资源、处理异常
```

Spring Boot 把这一切都自动化了。本项目里你**没有写任何一行建连接的代码**，只需要：

- 在 `pom.xml` 引依赖
- 在 `application.yml` 写几行配置
- 写一个 Mapper 接口 + `@Select` 注解

剩下的——驱动加载、连接池初始化、Mapper 代理生成、对象映射——全部由 Spring Boot 的"自动配置"完成。本文档讲清楚这个自动化背后到底发生了什么。

**FROM ME**

**JDBC**：是JDK内置的可调用数据库的官方API；

**SpringBoot**、**Druid**、**Mybatis**在Java项目数据库支持中的关系为：

- **SpringBoot**->根据yml配置文件将用户提供的信息使用SpringBoot自身封装好的方法使用JDBC进行注册；

- **Druid**->使用JDBC创建多个connect，封装好随时调用；

- **Mybatis**->原本是使用JDBC编写SQL语句，Mybatis封装好代码使用接口+注解的方式映射为JDBC语句；

---

## 2. 核心配置文件解析

### 2.1 `application.yml`

```yaml
spring:
  datasource:                     # ← Spring Boot 内置的 DataSource 自动配置前缀
    driver-class-name: com.mysql.cj.jdbc.Driver
    url: jdbc:mysql://localhost:3306/shiguang_mall?serverTimezone=Asia/Shanghai&useUnicode=true&characterEncoding=utf-8&useSSL=false&allowPublicKeyRetrieval=true
    username: root
    password: 123321

mybatis:                          # ← mybatis-spring-boot-starter 读取的前缀
  mapper-locations: classpath:mapper/*.xml
  type-aliases-package: com.pojo
  configuration:
    map-underscore-to-camel-case: true
```

**逐项解读：**

| 配置项 | 含义 | 谁来读 |
|---|---|---|
| `spring.datasource.url` | JDBC 连接串，含主机/端口/库名/连接参数 | DataSource 自动配置 |
| `spring.datasource.driver-class-name` | MySQL 驱动类的全限定名 | DataSource 自动配置 |
| `spring.datasource.username/password` | 登录凭据 | DataSource 自动配置 |
| `mybatis.mapper-locations` | XML 形式 SQL 文件的位置 | MyBatis 自动配置 |
| `mybatis.type-aliases-package` | 实体类包，让 XML 里可用短类名（如 `User` 而非 `com.pojo.User`） | MyBatis 自动配置 |
| `mybatis.configuration.map-underscore-to-camel-case` | DB 下划线命名 → Java 驼峰命名自动映射 | MyBatis 自动配置 |

### 2.2 `pom.xml` 三大核心依赖

```xml
<!-- 1. MyBatis 与 Spring Boot 整合 -->
<dependency>
    <groupId>org.mybatis.spring.boot</groupId>
    <artifactId>mybatis-spring-boot-starter</artifactId>
</dependency>

<!-- 2. MySQL JDBC 驱动 -->
<dependency>
    <groupId>com.mysql</groupId>
    <artifactId>mysql-connector-j</artifactId>
    <scope>runtime</scope>
</dependency>

<!-- 3. Druid 连接池（Spring Boot 4 专用 starter） -->
<dependency>
    <groupId>com.alibaba</groupId>
    <artifactId>druid-spring-boot-4-starter</artifactId>
</dependency>
```

这三个依赖是**分工**关系，不是替代关系：驱动管协议翻译、连接池管连接复用、MyBatis 管对象映射。三者缺一不可。

### 2.3 启动类上的关键注解

```java
@SpringBootApplication
@MapperScan("com.mall.demo.mapper")
public class DemoApplication { ... }
```

- `@SpringBootApplication`：触发 Spring Boot 自动配置机制。
- `@MapperScan("com.mall.demo.mapper")`：告诉 MyBatis 去这个包下找 Mapper 接口，为每个接口动态生成代理实现并注册为 Bean。

---

## 3. 连接链路：四层模型

把"Spring 连数据库"自底向上拆成四层，每层职责单一、上层依赖下层。

```
┌─────────────────────────────────────────────┐
│ 4. 业务调用链   Controller → Service → Mapper  │  ← 你写的代码
├─────────────────────────────────────────────┤
│ 3. MyBatis 映射层   方法 → SQL → 对象           │  ← 框架
├─────────────────────────────────────────────┤
│ 2. 连接池层 DataSource   借/还 Connection        │  ← 框架
├─────────────────────────────────────────────┤
│ 1. JDBC 驱动层   Java 调用 → MySQL 协议          │  ← MySQL 官方
└─────────────────────────────────────────────┘
```

### 3.1 JDBC 驱动层（最底层）

JDBC（Java Database Connectivity）是 Java 连数据库的**国家标准规范**，本质是一套接口（`java.sql.Connection`、`java.sql.Statement`、`java.sql.ResultSet` 等），定义在 JDK 里。

但接口不能直接干活，需要各数据库厂商提供**实现**。MySQL 官方驱动 `mysql-connector-j` 里的 `com.mysql.cj.jdbc.Driver` 就是这个实现：

```java
// 它实现了 java.sql.Driver 接口
public class Driver implements java.sql.Driver {
    public Connection connect(String url, Properties info) {
        // 解析 url，建立 TCP 连接到 MySQL Server
        // 把 JDBC 方法调用编码成 MySQL 私有协议的网络包
    }
}
```

**一句话理解：** 驱动是"Java 标准接口 ↔ MySQL 私有协议"的翻译官。

### 3.2 连接池层（DataSource）

每次 HTTP 请求都新建一条 TCP 连接（三次握手 + 鉴权）开销巨大，用完就断更浪费。于是引入**连接池**：启动时预先建好一批 `Connection` 放在池子里，用时借出、还时归池。

Spring Boot 里这个池子的抽象叫 `DataSource`：

```java
public interface DataSource {
    Connection getConnection() throws SQLException;  // 借连接
}
```

本项目用的实现是 **Druid**（阿里开源）。Spring Boot 看到依赖里有 `druid-spring-boot-4-starter`，自动配置时会：

1. 读 `spring.datasource.*` 下的配置；
2. `new DruidDataSource()`，把 url/username/password 设置进去；
3. 初始化一定数量的 `Connection`（初始大小、最小空闲、最大活跃都有默认值）；
4. 把这个 `DataSource` 注册成 Spring 容器里的 Bean。

> **扩展知识：** Spring Boot 默认内置 **HikariCP** 连接池（号称性能最高）。本项目因为显式引入了 Druid starter，Druid 会通过 `@ConditionalOnMissingBean` 抢占成为默认 `DataSource`。Druid 相对 Hikari 的优势是**监控功能丰富**（自带 SQL 执行统计、慢 SQL 日志、防火墙）。

到这一层，Spring 容器里已经有了一个能"借出真实 MySQL 连接"的 `DataSource` Bean。

### 3.3 MyBatis 映射层

光有 `Connection` 还得手写 SQL + 解析 `ResultSet`，太繁琐。MyBatis 做两件事：

#### (1) 生成 Mapper 代理

`mybatis-spring-boot-starter` 启动时扫描 `@MapperScan` 指定包下的所有接口，**为每个接口用 JDK 动态代理生成一个实现类**并注册为 Bean。看本项目的 `UserMapper`：

```java
public interface UserMapper {                    // ← 只是接口，没有任何实现代码
    @Select("select * from user where id = #{id}")
    User getById(Long id);
}
```

它能被 `@Autowired` 注入到 `UserService`，正是因为 MyBatis 给它生成了一个代理对象。调用 `userMapper.getById(1L)` 时，代理内部做了下面一串事：

```
读 @Select 注解的 SQL  →  把 #{id} 替换成参数值
   →  通过 DataSource.getConnection() 借连接
   →  执行 executeQuery()
   →  拿到 ResultSet
   →  根据返回类型 User，把一行数据映射成对象
   →  归还连接到池
   →  返回 User 对象
```

#### (2) 命名映射与类型别名

- `map-underscore-to-camel-case: true`：DB 字段 `user_name` 自动映射到 Java 字段 `userName`。本项目里 `User` 有 `id`、`name`，下划线/驼峰同名，所以这条规则暂时体现不出效果，但后续加 `create_time` 字段时就会自动映射到 `createTime`。
- `type-aliases-package: com.pojo`：让 XML 形式的 SQL 里可以写 `resultType="User"` 而非全限定名 `resultType="com.pojo.User"`。本项目用注解形式，暂时用不到，但保留为后续 XML Mapper 做准备。

### 3.4 业务调用链

本项目完整调用链（典型的三层架构）：

```
HTTP 请求  →  Controller  →  Service  →  Mapper  →  DataSource  →  MySQL
                 ↑            ↑           ↑            ↑
              @RestController  @Service    MyBatis代理   Druid池
```

- **Controller 层**：`@RestController` 负责接收 HTTP、参数校验、返回 JSON，**不碰数据库**。
- **Service 层**：`@Service` 编排业务逻辑、事务控制，调用 Mapper。
- **Mapper 层**（DAO）：只管 SQL 与对象的映射。

> **三层架构的核心约束：** Controller 不能直接调 Mapper，必须经过 Service。这让业务逻辑集中、可测试、可复用。

---

## 4. 一次请求的完整时序

以 `GET /user/1` 为例：

```
HTTP: GET /user/1
        │
        ▼
 UserController.getById(1)            ── @RestController + @GetMapping
        │
        ▼
 UserService.getUser(1)               ── @Service，Spring 单例
        │
        ▼
 UserMapper（MyBatis 代理对象）        ── 动态生成，非手写
        │  1. 读 @Select 注解
        │  2. 绑定参数 #{id} ← 1
        ▼
 SqlSession.selectOne(...)           ── MyBatis 核心 API
        │  3. 从 DataSource 借一个 Connection
        ▼
 DruidDataSource                     ── 池中取连接
        │
        │  4. 通过 JDBC 驱动发送 MySQL 协议包
        ▼
 MySQL Server (localhost:3306/shiguang_mall)
        │
        │  5. 执行 SQL，返回 ResultSet
        ▼
 MyBatis 把 ResultSet 一行 → User 对象   ── map-underscore-to-camel-case 生效
        │  6. 归还 Connection 到池
        ▼
 UserService 拿到 User
        │
        ▼
 Controller 序列化为 JSON 返回前端
```

---

## 5. 自动配置原理

你**没有写任何 `new DataSource()` 或 `new SqlSessionFactory()` 的代码**，那这些对象从哪来？答案在 Spring Boot 的"自动配置"机制。

### 5.1 自动配置的触发

启动类上的 `@SpringBootApplication` 是个组合注解，其中包含 `@EnableAutoConfiguration`。它的作用是：扫描 classpath 下所有 jar 包里的 `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` 文件，把里面列出的自动配置类依次加载。

### 5.2 与数据库相关的几个自动配置类

| 自动配置类 | 作用 | 触发条件（classpath 里有就装） |
|---|---|---|
| `DataSourceAutoConfiguration` | 创建 `DataSource` Bean | classpath 有 `DataSource` 实现 |
| `DataSourceTransactionManagerAutoConfiguration` | 创建事务管理器 | 有 `DataSource` |
| `MybatisAutoConfiguration` | 创建 `SqlSessionFactory`、扫描 `@Mapper` | 有 `mybatis-spring-boot-starter` |
| `DruidDataSourceAutoConfiguration`（Druid starter 提供） | 用 Druid 替代默认 DataSource | 有 `druid-spring-boot-4-starter` |

### 5.3 条件装配：`@ConditionalOnXxx`

自动配置类大量使用条件注解，避免"装错"或"重复装"：

- `@ConditionalOnClass(DataSource.class)` —— classpath 有这个类才装
- `@ConditionalOnMissingBean(DataSource.class)` —— 容器里没有现成的 `DataSource` 才装（这就是 Druid starter 能"抢占"默认 HikariCP 的原理）
- `@ConditionalOnProperty("spring.datasource.url")` —— 配了 url 才装

**这个机制的设计哲学：** "约定优于配置"——你引了 Druid 依赖，我就默认用 Druid；你没写 DataSource Bean，我就替你写一个；你想覆盖，自己写一个 `@Bean DataSource` 就行。

---

## 6. 常见配置项速查

### 6.1 DataSource 基础

```yaml
spring:
  datasource:
    driver-class-name: com.mysql.cj.jdbc.Driver
    url: jdbc:mysql://host:port/db?参数
    username: xxx
    password: xxx
```

### 6.2 Druid 连接池调优（可选）

```yaml
spring:
  datasource:
    druid:
      initial-size: 5          # 初始化连接数
      min-idle: 5              # 最小空闲
      max-active: 20           # 最大活跃
      max-wait: 60000          # 获取连接最长等待 ms
      stat-view-servlet:
        enabled: true          # 开启监控页 /druid/
```

### 6.3 MyBatis

```yaml
mybatis:
  mapper-locations: classpath:mapper/*.xml   # XML SQL 文件位置
  type-aliases-package: com.pojo            # 实体包（短类名）
  configuration:
    map-underscore-to-camel-case: true      # 下划线→驼峰
    cache-enabled: true                     # 二级缓存开关
    log-impl: org.apache.ibatis.logging.stdout.StdOutImpl  # 打印 SQL
```

---

## 7. 学习要点与延伸

1. **三层架构**：`Controller → Service → Mapper` 是 Spring 后端最经典分层。Controller 不碰数据库，Service 编排业务，Mapper 只管 SQL。

2. **自动配置**是 Spring Boot 的灵魂：少写 `new`，全靠 starter + yml 自动装配。如果哪天 `DataSource` 装不上，多半是缺 starter、yml 前缀错、或依赖冲突。

3. **`@MapperScan` vs `@Mapper`**：
   - `@MapperScan("com.xxx.mapper")`：在启动类上扫整个包（**推荐**，本项目用法）。
   - `@Mapper`：打在每个 Mapper 接口上。
   - 二选一，否则可能重复注册报错。

4. **`driver-class-name` 其实可省**：Spring Boot 6+ / Boot 4 时代，根据 `url` 前缀（如 `jdbc:mysql://`）能自动推断驱动类，写上是显式声明、可读性更好。

5. **连接池的取舍**：
   - **HikariCP**（Spring Boot 默认）：性能最高、代码极简。
   - **Druid**（本项目用）：监控丰富、SQL 防火墙、国内文档多。
   - 选哪个看团队习惯，性能差异在小项目里几乎无感。

6. **XML Mapper vs 注解 Mapper**：
   - 注解（`@Select`、`@Insert`）：简单 SQL，本项目用法，清爽。
   - XML：复杂动态 SQL（`<if>`、`<foreach>`），可读性好，配合 `mapper-locations` 加载。
   - 两者可在同一项目混用。

7. **事务**：`DataSourceTransactionManagerAutoConfiguration` 自动配了事务管理器，所以在 Service 方法上加 `@Transactional` 注解就能开事务，无需额外配置。

---

## 8. 排错指引

| 现象 | 可能原因 | 排查 |
|---|---|---|
| 启动报"Failed to determine a suitable driver class" | 没配 `spring.datasource.url` 或缺 JDBC 驱动 jar | 检查 yml 前缀、pom 是否引入 `mysql-connector-j` |
| 启动报"Access denied for user" | 用户名/密码错 | 在 MySQL 里 `SELECT USER();` 核对 |
| 启动报"Communications link failure" | 连不上 MySQL 服务 | 确认 MySQL 启动、端口、防火墙 |
| `@Autowired UserMapper` 报红/启动报缺 Bean | 忘了 `@MapperScan` 或路径写错 | 核对启动类 `@MapperScan` 包路径 |
| 接口返回字段为 null | 字段名映射不上 | 开启 `map-underscore-to-camel-case`，或实体类字段名与 DB 列名核对 |
| SQL 执行了但参数没传 | `#{xxx}` 与方法参数名不一致 | 方法参数加 `@Param("xxx")`，或开 `-parameters` 编译 |
| 想看实际执行的 SQL | MyBatis 日志未开 | 配 `mybatis.configuration.log-impl=...StdOutImpl` |

---

## 附录：本项目相关文件索引

- 启动类：`mall-server/src/main/java/com/mall/demo/DemoApplication.java`
- Controller：`mall-server/src/main/java/com/mall/demo/controller/UserController.java`
- Service：`mall-server/src/main/java/com/mall/demo/service/UserService.java`
- Mapper：`mall-server/src/main/java/com/mall/demo/mapper/UserMapper.java`
- 实体类：`mall-pojo/src/main/java/com/pojo/User.java`
- 配置文件：`mall-server/src/main/resources/application.yml`
- 依赖管理：`mall-server/pom.xml`、`mall-pojo/pom.xml`、根 `pom.xml`

---

*文档版本：v1.0 · 基于 Spring Boot 4.1.1 + MyBatis Spring Boot Starter 4.1.0 + Druid Spring Boot 4 Starter*
