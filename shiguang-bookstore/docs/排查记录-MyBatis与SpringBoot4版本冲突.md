# 排查记录：MyBatis 与 Spring Boot 4 版本冲突

> 事故日期：2026-09-23
> 项目：shiguang-mall（Spring Boot 4.1.1 多模块项目）
> 症状：启动即报错，无法连上数据库
> 关键词：`BeanDefinitionStoreException` / `factoryBeanObjectType` / 版本兼容性

---

## 0. 一句话结论

> **父 POM 里 Spring Boot 用的是 4.1.1，但 MyBatis 的版本照搬了 Spring Boot 2.7 老项目的 `2.2.0`。老版 MyBatis 向 Spring 注册 Mapper 的方式在新版 Spring 中已被禁止，导致启动阶段就崩溃。**

这个案例的典型之处在于：报错信息看起来像代码问题（`userMapper` 这个 Bean 出错了），实际上代码一行都没错，是**依赖版本不配套**。

---

## 1. 事故现场

### 1.1 当时在做什么

新建了 `shiguang-mall` 项目（模仿苍穹外卖的三模块结构：mall-server / mall-common / mall-pojo），配置了 MyBatis + Druid + MySQL，准备连接数据库。刚启动就报：

```
org.springframework.beans.factory.BeanDefinitionStoreException:
Invalid bean definition with name 'userMapper'
defined in file [...\mall-server\target\classes\com\mall\demo\mapper\UserMapper.class]:
Invalid value type for attribute 'factoryBeanObjectType': java.lang.String
```

### 1.2 相关代码（先看清楚"嫌疑人"长什么样）

启动类，扫描 Mapper：

```java
@SpringBootApplication
@MapperScan("com.mall.demo.mapper")
public class DemoApplication { ... }
```

出事的 Mapper，一个再普通不过的注解 SQL 接口：

```java
public interface UserMapper {
    @Select("select * from user where id = #{id}")
    User getById(Long id);
}
```

**第一印象：代码没有任何可疑之处。** 接口、注解、扫描包名全部正确。当代码看起来完全正确却依然报错时，就该把怀疑对象从"我的代码"转移到"我的依赖"。

---

## 2. 排查第一步：把报错当侦探小说读

拿到报错不要慌，先逐段拆解。这段报错里有三个关键线索：

### 线索一：异常类型 `BeanDefinitionStoreException`

Spring 的生命周期分几个阶段，报错发生在哪个阶段，直接决定了排查方向：

| 阶段 | 典型异常 | 说明问题出在 |
|---|---|---|
| **Bean 定义注册期**（装配前） | `BeanDefinitionStoreException` | 依赖/配置层面，代码还没开始跑 |
| Bean 创建期（装配中） | `BeanCreationException` | 注入失败、构造失败 |
| 运行期 | `NullPointerException` 等 | 业务逻辑 |

`BeanDefinitionStoreException` 意味着：**程序死在了"点名册登记"阶段**——Spring 刚要登记 userMapper 这个 Bean 的元信息就崩了，业务代码根本没执行过。这一阶段的错误，九成和依赖版本、自动配置有关。

### 线索二：`userMapper` 是谁

注意报错里的名字是 `userMapper`（小写开头），这是 MyBatis 扫描器给 Mapper 接口生成的**动态代理 Bean**，不是你手写的类。也就是说：报错的"受害者"是 MyBatis 自己生产出来的东西。

**受害者不等于凶手。** UserMapper 本身没问题，是"生产它的流水线"（MyBatis-Spring 的扫描器）和"质检员"（新版 Spring）发生了冲突。

### 线索三：`Invalid value type for attribute 'factoryBeanObjectType': java.lang.String`

这是本案的核心证据，需要两个知识点拼起来看：

1. `factoryBeanObjectType` 是 **MyBatis-Spring 在注册 Mapper Bean 时自己塞进去的属性**，老版本里它塞的是一个字符串（类的全限定名）；
2. **Spring Framework 6.1 起（对应 Spring Boot 3.2+）收紧了校验**：这个属性必须传 `Class` 类型，传字符串直接拒绝。

一个在塞 String（老 MyBatis 的习惯），一个只收 Class（新 Spring 的规矩）——两边都对，但互相不兼容。这就是典型的**跨大版本依赖错配**。

### 推理链总结

```
报错发生在 Bean 定义注册期（不是业务代码）
    ↓
出错 Bean 是 MyBatis 扫描器生成的代理（userMapper）
    ↓
属性 factoryBeanObjectType 类型不合法（String vs Class）
    ↓
这是 MyBatis-Spring 与 Spring Framework 之间的接口约定变了
    ↓
结论：MyBatis-Spring 版本太老，配不上当前 Spring 版本
    ↓
去 pom.xml 验证版本号
```

---

## 3. 排查第二步：读 pom.xml 验证猜想

打开父 POM，两个事实摆在眼前：

```xml
<parent>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>4.1.1</version>          <!-- Spring Boot 4.x，非常新 -->
</parent>

<properties>
    <mybatis.spring>2.2.0</mybatis.spring>   <!-- 2.x 时代的 MyBatis -->
</properties>
```

**根本原因找到了**：这个项目的父 POM 是从苍穹外卖（Spring Boot 2.7.3）整段复制过来的，只把 Spring Boot 版本改成了 4.1.1，但 `<properties>` 里的整套依赖版本还停留在 SB2 时代。

> ⚠️ **教训：复制老项目配置时，要带着"版本上下文"意识。** 一个项目的 pom 是一个配套的生态整体，不能只换框架版本不换全家桶。SB2 → SB3 → SB4 之间横着 javax→jakarta 的包名迁移、自动配置机制的收紧、大量第三方 starter 的坐标更名，每一项都是暗雷。

### 版本对照表（排查时的"对号入座"依据）

| Spring Boot | mybatis-spring-boot-starter 要求 |
|---|---|
| 2.x | 2.2.x / 2.3.x |
| 3.0 ~ 3.1 | 3.0.x |
| 3.2 ~ 3.5 | 3.0.3+（**从这个版本起修复了本案例的报错**） |
| 4.x | 4.x |

### 为什么第一个炸的是 userMapper？

`@MapperScan("com.mall.demo.mapper")` 会扫描包下所有接口并逐个注册。`UserMapper` 恰好是这个包里唯一的接口，于是成了**第一个被点名、第一个触发冲突**的受害者。就算没有这个 Mapper，扫到别的 Mapper 也会炸出同样的错——报错里的类名只是"点名顺序"，不是"病因"。

---

## 4. 排查第三步：修复方案决策

发现版本错配后，有两条路，各有代价：

| 方案 | 做法 | 优点 | 代价 |
|---|---|---|---|
| **A. 向下对齐** | Spring Boot 降回 2.7.3（与教程一致） | 一行改动，整套老依赖立刻能用 | 用不上新特性 |
| **B. 向上升级** | 保留 4.1.1，把全家桶升到 SB4 配套版本 | 技术栈最新 | 要连升七八个依赖，部分生态对 SB4 支持未必成熟 |

**决策依据**（这是排错之外的第二层判断）：

- 项目里有没有"必须用旧版"的硬约束？（无）
- 现有代码对旧 API 的依赖程度？（未知，需检查）
- 学习目的还是生产目的？（学习，跟教程走更稳，但用户选择了跟进新技术）

最终选择**方案 B**。选完之后不能立刻动手，还有两步准备工作。

---

## 5. 动手前的两步准备（大多数人会跳过，然后踩坑）

### 5.1 不凭记忆猜版本，去仓库查证

我对 Spring Boot 4 生态的版本号没有十足把握（它发布较新），**凭印象写版本号是排错的大忌**——猜错了又要多排查一轮。于是直接查 Maven 中央仓库的 `maven-metadata.xml`，拿真实数据：

```
https://repo1.maven.org/maven2/{groupId路径}/{artifactId}/maven-metadata.xml
```

查询结果（关键发现用 ★ 标出）：

| 依赖 | 查到的最新版本 | 说明 |
|---|---|---|
| mybatis-spring-boot-starter | **4.1.0** ★ | 与 SB 4.1.x 正好配套 |
| druid-spring-boot-**4**-starter | **1.2.28** ★ | 官方真出了 SB4 专用 starter，不用赌 3-starter 的兼容性 |
| pagehelper-spring-boot-starter | 4.1.1 | 版本线跳到了 4.x |
| mysql-connector-j | 9.7.0 | 由 Spring Boot 官方管理版本即可 |
| jjwt-api | 0.13.0 | 已拆分为 api/impl/jackson 三构件 |
| fastjson2 | 2.0.65 | 取代有漏洞的 fastjson 1.2.76 |
| poi-ooxml | 5.5.1 | 取代 2017 年的 3.16 |

查证带来两个直接收益：确认了 mybatis 4.1.0 存在；**发现了 `druid-spring-boot-4-starter`**——如果没有这一步，很可能沿用 SB3 的 `druid-spring-boot-3-starter`，赌它能兼容 SB4，埋下下一个雷。

### 5.2 评估"爆炸半径"：升级会不会打断现有代码

大版本升级最怕的不是依赖本身，而是**代码里引用的旧 API 消失**。全局搜一遍高风险关键词：

```
grep: javax\. | springfox | swagger | fastjson | jjwt | aliyun
结果：无匹配
```

代码里没有任何旧 API 引用 → 升级阻力为零 → 可以放心动手。**如果这里有匹配，每一个匹配点都是一个需要同步改造的位置**，要提前列出来。

---

## 6. 实施修改（改了什么，为什么敢这么改）

### 6.1 父 POM：properties + dependencyManagement 整体换代

- 版本号全部换成 5.1 查证过的值
- `aspectj` 条目**删除**——Spring Boot 官方 BOM 自己管理这个版本，自定一个旧号反而会覆盖官方的新版
- `javax.xml.bind:jaxb-api` 条目**删除**——SB4 已全面迁移到 `jakarta.*`，javax 系 JAXB 已无用武之地
- `fastjson` / `commons-lang` 换成维护中的 `fastjson2` / `commons-lang3`（坐标都变了）
- `jjwt` 0.13 拆成三个构件分别管理（api 编译期 + impl/jackson 运行期）

### 6.2 mall-server 的 pom：三处外科手术

```xml
<!-- 1. MySQL 驱动：坐标迁移 + 删掉硬编码的旧版本号 -->
<dependency>
    <groupId>com.mysql</groupId>        <!-- 旧坐标是 mysql:mysql-connector-java -->
    <artifactId>mysql-connector-j</artifactId>
    <scope>runtime</scope>              <!-- 版本交给 Spring Boot 官方管理 -->
</dependency>

<!-- 2. Druid：换成 SB4 专用 starter -->
<artifactId>druid-spring-boot-4-starter</artifactId>

<!-- 3. 删除 javax.xml.bind:jaxb-api（代码里没人用它，SB4 也不需要） -->
```

> 细节：旧配置里 `<version> 8.0.30</version>` 的**版本号前面有个空格**，还能正常解析，但这种写法埋着解析隐患。顺手删掉硬编码版本号，交给官方 BOM 管理，以后升级 Spring Boot 驱动版本自动跟着走。

### 6.3 顺手修掉一个埋着的 Bug

检查配置文件时发现：

```yaml
mybatis:
  type-aliases-package: com.example.entity   # ❌ 项目里根本没有这个包！
```

实体类实际在 `com.pojo`。这个错误之所以还没炸，是因为当前只有一个用 `@Select` 注解的 Mapper，没走到别名解析。**排查 A 问题时顺手检查周边配置，能把 B 问题消灭在爆炸之前。** 改为 `com.pojo`。

---

## 7. 验证：怎么证明"修好了"而不是"看起来好了"

### 7.1 选择验证手段

改 pom ≠ 修好，必须有**能触发原始故障路径**的验证。幸运的是项目脚手架自带一个测试类：

```java
@SpringBootTest
class DemoApplicationTests {
    @Test
    void contextLoads() { }
}
```

这个测试看似什么都没做，实际上 `@SpringBootTest` 会**完整拉起 Spring 容器**——包括触发 `@MapperScan` 扫描、Mapper Bean 注册、数据源自动装配，**恰好是原始报错的完整执行路径**。跑通它 = 修复生效。

### 7.2 执行与解读

```bash
mvn -pl mall-server -am clean test
```

结果：

```
Started DemoApplicationTests in 4.431 seconds
Tests run: 1, Failures: 0, Errors: 0
BUILD SUCCESS
```

### 7.3 诚实地标注验证边界

**测试通过 ≠ 万事大吉**，还有两个已知边界：

1. Druid 连接池默认**懒加载**——容器启动不等于数据库连通。真正执行 SQL 时才建连接，所以还要确认 MySQL 在运行、`shiguang_mall` 库和表已建好；
2. 日志里的 Mockito "self-attaching" 警告是无害的（未来 JDK 收紧动态 agent 的预告），**要能区分"警告"和"错误"**，不要被吓到也不要忽略真错误。

---

## 8. 方法论沉淀：这次排查可复用的套路

1. **报错三要素**：谁抛的异常（Spring）、哪个对象出事（userMapper 代理）、具体抱怨什么（属性类型不合法）。三要素齐了，方向就定了。

2. **用"生命周期阶段"给问题定性**：装配期报错 → 查依赖/配置；运行期报错 → 查逻辑/数据。本案发生在装配期，所以从一开始就不该怀疑业务代码。

3. **受害者 ≠ 凶手**：报错点名的类往往只是"第一个踩雷的"，要顺着它找生产它的机制。

4. **版本要成套看**：Spring Boot 大版本 + MyBatis/Druid/PageHelper 等 starter 是配套生态，升级一个必须联动检查全部。对照官方版本矩阵对号入座。

5. **不猜版本号，查仓库**：`repo1.maven.org/maven2/.../maven-metadata.xml` 一查一个准。凭记忆写版本号 = 给自己埋新雷。

6. **大升级前先测"爆炸半径"**：全局 grep 旧包名（`javax.`）、旧框架关键词，每一个命中点都是一个待改造项。

7. **找最小验证闭环**：优先找能复现原始故障的现成手段（如 `@SpringBootTest` 的 contextLoads），比"重新启动一次试试"更有说服力。

8. **顺手排除相邻隐患**：查 A 问题时发现的 B 问题（错误包名、版本号里的空格），当场修掉，成本最低。

---

## 附录：常用排查命令

```bash
# 查看实际生效的依赖树（版本冲突排查神器，本案备用手段）
mvn dependency:tree -pl mall-server

# 只编译不运行（快速验证 pom 改动没把依赖搞坏）
mvn clean compile -pl mall-server -am

# 完整验证（拉起 Spring 上下文，触发 Mapper 扫描与自动装配）
mvn test -pl mall-server -am

# 查某个依赖在中央仓库有哪些版本（浏览器直接访问）
# https://repo1.maven.org/maven2/org/mybatis/spring/boot/mybatis-spring-boot-starter/maven-metadata.xml
```

## 附录：本次最终版本清单

| 依赖 | 旧（SB2 时代） | 新（SB4 配套） |
|---|---|---|
| mybatis-spring-boot-starter | 2.2.0 | 4.1.0 |
| druid | druid-spring-boot-starter 1.2.1 | druid-spring-boot-4-starter 1.2.28 |
| fastjson | 1.2.76 | fastjson2 2.0.65 |
| commons-lang | 2.6 | commons-lang3 3.20.0 |
| pagehelper | 1.3.0 | 4.1.1 |
| knife4j | 3.0.2（springfox 系） | knife4j-openapi3-jakarta 4.5.0 |
| jjwt | 0.9.1 单构件 | 0.13.0（api/impl/jackson） |
| poi | 3.16 | 5.5.1 |
| MySQL 驱动 | mysql:mysql-connector-java 8.0.30 | com.mysql:mysql-connector-j（官方管理） |
| lombok | 1.18.46 | 1.18.48 |
