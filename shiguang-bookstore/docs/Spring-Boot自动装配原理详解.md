# Spring Boot 自动配置与自动装配原理详解

> 适用项目：shiguang-mall（Spring Boot 4.x + MyBatis + Druid + MySQL）
> 目标读者：刚接触 Spring Boot、想搞清楚"为什么只写 yml 和注解,框架就能跑起来"的同学
> 配套代码：`mall-server` 模块
> 关联文档：[Spring-Boot数据库连接机制详解.md](./Spring-Boot数据库连接机制详解.md)

---

## 目录

1. [Spring Boot 是什么、能干什么](#1-spring-boot-是什么能干什么)
2. [核心概念:容器与 Bean](#2-核心概念容器与-bean)
3. [`@SpringBootApplication` 一行注解说了三件事](#3-springbootapplication-一行注解说了三件事)
4. [Spring Boot 的三大特性](#4-spring-boot-的三大特性)
5. [自动装配原理:类比到真实](#5-自动装配原理类比到真实)
6. [条件注解:按需生效的关键](#6-条件注解按需生效的关键)
7. [Bean 的两种来源](#7-bean-的两种来源)
8. [配置文件 yml 在装配里扮演什么角色](#8-配置文件-yml-在装配里扮演什么角色)
9. [启动到装配的完整时序](#9-启动到装配的完整时序)
10. [约定优于配置:设计哲学](#10-约定优于配置设计哲学)
11. [项目实例对照](#11-项目实例对照)
12. [学习要点](#12-学习要点)
13. [如何亲手验证装配效果](#13-如何亲手验证装配效果)

---

## 1. Spring Boot 是什么、能干什么

### 1.1 一句话定位

**Spring**：实现容器、大仓库，将对象Bean化管理

**Spring Boot** ：**Spring + 一套自动化机制 + 内置 Web 服务器**的组合包。

### 1.2 它替你解决了什么

在裸 Spring 时代,搭一个 Web 项目要手写一堆样板:

- 手写 XML 配置文件(applicationContext.xml)
- 手写 DataSource、SqlSessionFactory 的 `<bean>` 标签
- 手动部署到 Tomcat
- 手动管理依赖版本

Spring Boot 把这些全部自动化了:

| 它能干的事 | 替你省下的事 |
|---|---|
| **自动配置** | 不用写 XML,引依赖即装出对应 Bean |
| **自动装配** | 不用 `new`,容器替你创建并注入对象 |
| **内嵌 Web 服务器** | 不用装 Tomcat,`main` 方法一跑就能接 HTTP |
| **起步依赖(starter)** | 一个 `starter-xxx` 依赖拉一整套相关 jar |
| **生产就绪监控(actuator)** | 自带健康检查、指标暴露端点 |
| **外部化配置** | yml/properties/env 多层覆盖 |

**最关键、最容易困惑的两个词**——自动配置 vs 自动装配,后文专门拆开讲。

---

## 2. 核心概念:容器与 Bean

理解 Spring Boot 之前,先理解 Spring 的两个底层概念。

### 2.1 容器(仓库)

Spring 的核心是一个**容器**(ApplicationContext)。把它想成一个**大仓库**:

- 仓库里存的是各种**对象**。
- 你需要某个对象时,不用自己 `new`,直接从仓库里取。
- 仓库管理员负责进货、上架、登记。

### 2.2 Bean(被管理的对象)

仓库里那些**被 Spring 管起来的对象**,有个专门的名字叫 **Bean**。本质就是普通的 Java 对象,只不过它的创建、初始化、销毁都由 Spring 接管,你不用 `new`,只用 `@Autowired` 去要。

```java
@Service                       // ← 这个注解让类成为 Bean 候选
public class UserService {

    @Autowired                 // ← 让仓库把 UserMapper 送一个过来
    private UserMapper userMapper;
}
```

你写的 `@Autowired` 就是在说:**"我需要 `UserMapper` 这个零件,仓库你给我送一个过来。"** 你没 `new` 它,是仓库送的。

**那么问题来了:仓库里这些对象,一开始是谁放进去的?**——这就是"装配"要解决的事。

---

## 3. `@SpringApplication` 一行注解说了三件事

打开项目启动类:

```java
@SpringBootApplication                // ← 组合注解,等价于下面三个
@MapperScan("com.mall.demo.mapper")
public class DemoApplication {
    public static void main(String[] args) {
        SpringApplication.run(DemoApplication.class, args);
    }
}
```

`main` 方法里就一行 `SpringApplication.run(...)`,这一行执行下去,**仓库就开张了**。开张过程中,`@SpringBootApplication` 这个注解其实**组合**了三件事:

| 等价注解 | 人话翻译 | 谁负责 |
|---|---|---|
| `@SpringBootConfiguration` | 这个类本身可以登记一些对象(配置类) | 配置 |
| `@EnableAutoConfiguration` | 请帮我**自动进货**(重点!) | 自动配置 |
| `@ComponentScan` | 请帮我**扫一遍启动类所在包** | 组件扫描 |

第三件最容易懂:**你自己写的 `UserService`、`UserController`,就是这条规则被放进仓库的**——前提是你在类上打了 `@Service` / `@RestController` 这种注解。仓库扫到注解,就把这个类 new 一个出来放进去。

---

## 4. Spring Boot 的三大特性

把第 3 节的三件事扩展一下,就是 Spring Boot 的三大核心特性:

### 4.1 组件扫描(Component Scanning)

**解决:** "你写的业务类怎么进容器?"

- 启动类所在包及子包下,凡是有 `@Component` / `@Service` / `@Controller` / `@Repository` 注解的类,都会被 Spring 找到,自动 new 一个放仓库。
- 本项目里 `com.mall.demo.service.UserService`、`com.mall.demo.controller.UserController` 都是因为这条规则被装进容器的。

### 4.2 自动配置(Auto Configuration)

**解决:** "框架那些对象怎么进容器?"

- Spring Boot 启动时读一份**自动配置清单**(每个 starter jar 里都带一份),根据条件判断要不要往容器里加对象。
- 你引了 `mysql-connector-j` + `druid starter` → 它自动 new 一个 `DruidDataSource` 放容器。
- 你引了 `mybatis-spring-boot-starter` → 它自动 new 一个 `SqlSessionFactory` 放容器。
- **你全程没写任何 `new`。**

### 4.3 自动装配(Auto Wiring)

**FROM ME**

在本项目中使用到的jar依赖，对于提供自动装配清单的jar/以及本项目中使用注解标注的类，SpringBoot会将它们一一放在**容器**中，并在需要的时候使用@Autowired从容器中拿出来放入需要的变量中。

**解决:** "容器里对象之间怎么互相找到对方?"

- 一个 Bean 需要另一个 Bean 时,Spring 看它字段或构造参数上的 `@Autowired`,**自动从容器里找同类型的 Bean 塞进去**。
- 比如 `UserService` 需要 `UserMapper`,Spring 看 `@Autowired` → 从容器找 `UserMapper` 类型的 Bean → 注入。

> **术语澄清:** 中文社区里"自动配置"和"自动装配"经常混用,但严格区分:**自动配置**讲的是"容器里凭空多出对象";**自动装配**讲的是"对象之间互相注入依赖"。本文档主标题虽叫"自动装配原理详解",但两个机制都讲,因为它们一起才让项目跑起来。

---

## 5. 自动装配原理:类比到真实

### 5.1 类比:开奶茶店

想象你开了家奶茶店(启动 Spring Boot):

- 你**没装奶盖机** → 仓库管理员看到没机器,就不进奶盖。
- 你**装了奶盖机** → 管理员看到机器在场,就自动进奶盖、相关耗材,摆好。
- 你**装了 2 台奶盖机** → 管理员只摆一份,避免重复。

Spring Boot 干的事一模一样:

- 你**没引 MySQL 驱动 jar** → 管理员看不到 → 不进"数据源"对象。
- 你**引了 MySQL 驱动 + Druid starter** → 管理员看到 → 自动 new 一个连接池对象放仓库。
- 你**引了 MyBatis starter** → 管理员看到 → 自动 new 一个 SQL 会话工厂放仓库(还会顺手把仓库里已有的连接池拿过来配上)。

**关键点:你全程没写任何 `new`。** 只引了 jar、写了 yml,Spring Boot 看一眼"有什么料",自己决定"做什么菜"。

### 5.2 真实机制

```
启动类 @SpringBootApplication
   ↓ 其中 @EnableAutoConfiguration 起作用
读 classpath 下所有 jar 里的:
   META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports
   ↓
拿到一份"候选自动配置类全限定名"列表(上百个)
   ↓
对每个候选做 @ConditionalOnXxx 条件过滤
   ↓
通过的自动配置类被注册,执行其中的 @Bean 方法
   ↓
方法返回的对象 → 注册成 Bean → 放进容器
```

### 5.3 不要被类名吓到

你以后看到任何陌生的 `XxxAutoConfiguration` 类,记住它就是**"清单上的一条货品"**:

- 它本质上只是一个带 `@Configuration` 的普通 Java 类。
- 类里面的 `@Bean` 方法,每个负责"造一个对象"。
- 类外面的 `@ConditionalOnXxx` 是这条货品的"上架条件"。

自动配置不是魔法,是**带条件的清单 + 按条件执行的方法**。

---

## 6. 条件注解:按需生效的关键

这是自动装配能"按需生效"的精髓。管理员手里那份清单上,每个货品旁边都写着一句话**条件**。

### 6.1 常用条件注解

| 注解 | 含义 | 本项目举例 |
|---|---|---|
| `@ConditionalOnClass(X.class)` | classpath 有这个类才生效 | 引了 `mysql-connector-j` → 有 JDBC 类 → 数据源相关配置生效 |
| `@ConditionalOnMissingBean(X.class)` | 容器里没有这个 Bean 才生效 | Druid 抢占默认 HikariCP 的原理 |
| `@ConditionalOnProperty(prefix=..., name=...)` | 配了该属性才生效 | yml 配了 `spring.datasource.url` → 数据源配置生效 |
| `@ConditionalOnBean(X.class)` | 容器已有这个 Bean 才生效 | MyBatis 自动配置依赖 `DataSource` 已存在 |

### 6.2 例子:Druid 为什么"抢占"了 HikariCP

Spring Boot 默认连接池是 HikariCP,本项目用了 Druid。看 Druid starter 里大致逻辑:

```java
@Configuration
@ConditionalOnClass(DruidDataSource.class)
public class DruidDataSourceAutoConfigure {

    @Bean
    @ConditionalOnMissingBean({DataSource.class, XADataSource.class})
    public DataSource dataSource(...) {
        return new DruidDataSource();
    }
}
```

两个条件叠加效果:

1. classpath 有 Druid → 第一个条件通过
2. 容器还没有 `DataSource` Bean → 第二个条件通过 → 创建 Druid 的 Bean

而 HikariCP 的自动配置类也有类似 `@ConditionalOnMissingBean(DataSource.class)`。加载顺序上 Druid 先注册成功,HikariCP 看到容器里已有 `DataSource` 就退出。

**这就是"约定优于配置"在你项目里的体现**:你引了 Druid 依赖,系统默认用 Druid,不用你多说一句。

---

## 7. Bean 的两种来源

你的项目里 Bean 来自两个完全不同的来源,理解这点能解 80% 的困惑。

### 7.1 来源 A:你写的代码 → `@ComponentScan` 扫描

```java
@Service                          // ← 你打的注解
public class UserService { ... }

@RestController                   // ← 你打的注解
public class UserController { ... }
```

这些 Bean 是你自己写的代码,通过启动类上的 `@ComponentScan` 扫描包路径找到的。

### 7.2 来源 B:框架带的自动配置 → `AutoConfiguration.imports`

```
DruidDataSource、SqlSessionFactory、Druid 监控 Servlet...
```

这些 Bean 你**一行代码没写**,来自第三方 jar 里的自动配置类。Spring Boot 根据条件注解自动决定要不要装。

### 7.3 对比表

| 对比项 | 来源 A(用户代码) | 来源 B(自动配置) |
|---|---|---|
| 写在哪 | 你项目的 `com.mall.demo.*` | 第三方 jar 的 `XxxAutoConfiguration` |
| 触发方式 | `@ComponentScan` 扫描包 | `@EnableAutoConfiguration` 读 imports 文件 |
| 生效条件 | 在扫描包内 + 有 `@Component` 系列注解 | `@ConditionalOnXxx` 条件通过 |
| 你做了什么 | 打注解 + 写业务代码 | 引依赖 + 在 yml 配参数 |

**记住这条分界线**:看到任何陌生类,先问一句——**"这是我自己写的业务类,还是框架清单上的一条货品?"** 心里就有底了。

---

## 8. 配置文件 yml 在装配里扮演什么角色

`application.yml` 不是"配置完才生效"那么简单,它有三种用途:

### 8.1 提供属性值给自动配置类判断

```yaml
spring:
  datasource:
    url: jdbc:mysql://...
```

条件注解 `@ConditionalOnProperty(prefix="spring.datasource", name="url")` 会去读它,**配了 url 才触发数据源自动配置**。

### 8.2 提供属性值给 Bean 实例化

自动配置类 new 对象时,会通过 `@ConfigurationProperties` 或 `@Value` 把 yml 里的值绑到对象字段上:

```java
DruidDataSource ds = new DruidDataSource();
ds.setUrl(yml里的url);           // ← yml 注入
ds.setUsername(yml里的username);
ds.setPassword(yml里的password);
```

### 8.3 覆盖框架默认值

每个自动配置类都有一套默认值(比如默认连接池大小、默认端口 8080)。yml 写了就用你的,没写就用默认的。这就是"约定优于配置"。

---

## 9. 启动到装配的完整时序

以 shiguang-mall 启动为例,从 `main` 方法到容器就绪:

```
1. 运行 SpringApplication.run(DemoApplication.class, args)
   ↓
2. 创建 Spring 容器(ApplicationContext)
   ↓
3. 读 classpath 下所有 jar 的 AutoConfiguration.imports 清单
   ↓
4. 遍历清单,对每条做 @ConditionalOnXxx 条件评估
   ↓
5. 通过的自动配置类被注册
   ↓
   ├─→ DataSourceAutoConfiguration
   │     @ConditionalOnClass(DataSource.class)        ✓ 有 mysql-connector-j
   │     @ConditionalOnProperty(spring.datasource.url) ✓ 你 yml 配了
   │     → 但具体用 Druid 还是 HikariCP?
   │
   ├─→ DruidDataSourceAutoConfigure (先加载)
   │     @ConditionalOnClass(DruidDataSource.class)   ✓ 有 druid starter
   │     @ConditionalOnMissingBean(DataSource.class) ✓ 容器还没
   │     → new DruidDataSource(),设 yml 参数 → 注册成 Bean
   │
   ├─→ HikariCP 自动配置 (后加载)
   │     @ConditionalOnMissingBean(DataSource.class) ✗ 容器已有,跳过
   │
   ├─→ MybatisAutoConfiguration
   │     @ConditionalOnBean(DataSource.class)        ✓ 上一步已装
   │     → new SqlSessionFactory,绑定 DataSource → 注册成 Bean
   │
   └─→ @MapperScan 触发,为 com.mall.demo.mapper 下每个接口生成代理 Bean
   ↓
6. 组件扫描 @ComponentScan
   → 找到 UserService(@Service)、UserController(@RestController)
   ↓
7. 解决 Bean 之间的依赖注入
   → UserController 需要 UserService   → 注入
   → UserService 需要 UserMapper       → 注入
   → MyBatis 自动配置需要 DataSource   → 注入
   ↓
8. 容器启动完毕,所有 @Autowired 都能拿到对象
   ↓
9. 内嵌 Tomcat 就绪,开始监听 8080 端口
```

---

## 10. 约定优于配置:设计哲学

这是整个 Spring Boot 的设计灵魂,几条原则贯穿全部:

### 10.1 你引了什么依赖,系统就默认用什么实现

- 引了 Druid → 默认用 Druid,不是 HikariCP
- 引了 `spring-boot-starter-web` → 默认用 Tomcat,不是 Jetty
- 引了 `mybatis-spring-boot-starter` → 默认用 MyBatis

### 10.2 你不写,我就替你写;你要写,我就让位

每个自动配置类都有 `@ConditionalOnMissingBean`,看到你自己写了同类型 Bean,就让位。所以覆盖默认行为的方式很简单——自己写一个 `@Bean`。

### 10.3 你不配,我就用默认值;你配了,就用你的

yml 不配 `server.port`,默认 8080;配了 `server.port: 9090`,就用 9090。所有配置项都有默认值,不写也能跑,要改就在 yml 写一行。

### 10.4 起步依赖(starter)一键拉一整套

```
spring-boot-starter-web   → Tomcat + Spring MVC + Jackson + Validation
mybatis-spring-boot-starter → MyBatis + 整合代码 + 自动配置类
druid-spring-boot-4-starter → Druid + 自动配置类
```

一个 starter 拉一整套 jar + 自动配置,你只管引依赖、写 yml,运行时的事框架全包。

---

## 11. 项目实例对照

把原理对照回 shiguang-mall 启动后的容器,看实际装出来哪些 Bean:

| Bean | 来源 | 触发条件 |
|---|---|---|
| `DruidDataSource` | 自动配置(Druid starter) | classpath 有 Druid + yml 有 url |
| `SqlSessionFactory` | 自动配置(MyBatis starter) | classpath 有 MyBatis + 容器有 DataSource |
| `UserMapper`(代理) | `@MapperScan` 触发 | 启动类注解扫描了 `com.mall.demo.mapper` |
| `UserService` | 组件扫描 | 类上有 `@Service`,在扫描包内 |
| `UserController` | 组件扫描 | 类上有 `@RestController`,在扫描包内 |
| `DataSourceTransactionManager` | 自动配置 | 容器有 DataSource |

装配完毕后的依赖链:

```
UserController
    ↓ @Autowired
UserService
    ↓ @Autowired
UserMapper (MyBatis 代理)
    ↓ 内部依赖
SqlSessionFactory
    ↓ 依赖
DruidDataSource (连池)
    ↓ JDBC
MySQL Server
```

每一层都由自动装配/组件扫描各司其职装出来,你只写了 `@Service` / `@RestController` / `@MapperScan` / `@Select` 这几个注解。

---

## 12. 学习要点

### 12.1 必须记住的五个关键词

1. **容器/仓库** —— 存对象的地方。
2. **Bean** —— 仓库里被管理的对象。
3. **`@SpringBootApplication`** —— 一行注解说三件事:配置 + 自动进货 + 扫包。
4. **清单 + 条件** —— 自动装配本质:"带条件的清单,逐条判断是否进货"。
5. **约定优于配置** —— 引了什么 jar,系统默认用对应实现。

### 12.2 三个最容易混淆的点

| 容易混淆 | 正确理解 |
|---|---|
| "自动配置" = "自动装配" | 严格区分:自动配置讲"容器凭空多出对象";自动装配讲"对象之间互相注入依赖" |
| 看到陌生 `XxxAutoConfiguration` 觉得高深 | 它就是一个带 `@ConditionalOnXxx` 的普通 Java 类,里面的 `@Bean` 方法造对象 |
| "JDBC 语法" | JDBC 是 JDK 内置的一套数据库访问 API(以接口为主),不是 Java 语法扩展,本质是调一组标准库的类和方法 |

### 12.3 推进学习的下一步

1. 看一个真实的自动配置类源码(如 `DataSourceAutoConfiguration`),验证"带条件的清单"。
2. 自己写一个 `@Bean DataSource` 覆盖默认行为,验证"让位机制"。
3. 用启动日志的 `--debug` 看条件评估报告,验证"哪些生效、哪些跳过"。

---

## 13. 如何亲手验证装配效果

### 13.1 启动日志加 `--debug`

在启动参数或 IDEA Run Configuration 的 Program arguments 加 `--debug`,启动后会打印 **Conditions Evaluation Report**,你能看到:

- 哪些自动配置类被加载(POSITIVE match)
- 哪些被跳过(NEGATIVE match)及原因
- 对理解"为什么 Druid 生效而 HikariCP 没生效"特别直观

### 13.2 自己写一个 Bean 覆盖默认

在启动类所在包下建个配置类:

```java
@Configuration
public class MyConfig {

    @Bean
    public DataSource dataSource() {
        // 自定义一个 DataSource
        // 因为自动配置类有 @ConditionalOnMissingBean,看到你写了就让位
        return new MyCustomDataSource();
    }
}
```

启动后 `@Autowired DataSource` 拿到的就是你写的这个,Druid/HikariCP 自动配置都会退出。这就是"覆盖"机制的实操验证。

### 13.3 在 Bean 里打印自己被创建的时机

```java
@Service
public class UserService {
    public UserService() {
        System.out.println("UserService 被创建,此时容器正在装配");
    }
}
```

启动后控制台能看到这条打印,你能直观感受到"它真的被容器 new 了一次,而不是每次 `@Autowired` 都 new"。

---

## 附录:相关文件索引

- 启动类:`mall-server/src/main/java/com/mall/demo/DemoApplication.java`
- 业务代码:`mall-server/src/main/java/com/mall/demo/{controller,service,mapper}/`
- 实体类:`mall-pojo/src/main/java/com/pojo/User.java`
- 配置文件:`mall-server/src/main/resources/application.yml`
- 依赖管理:`pom.xml`、`mall-server/pom.xml`、`mall-pojo/pom.xml`
- 关联文档:[Spring-Boot数据库连接机制详解.md](./Spring-Boot数据库连接机制详解.md)

---

*文档版本:v1.0 · 基于 Spring Boot 4.1.1*
*写作策略:类比先行 + 原理对应 + 项目实例验证,适合从零理解 Spring Boot 自动化机制的同学*
