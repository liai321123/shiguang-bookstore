/**
 * 通用基础模块（TDD §4.1）。
 *
 * <p>职责：统一响应体 {@code Result}/{@code PageResult}、错误码、业务异常、
 * 全局异常处理器、JWT 工具、登录上下文 ThreadLocal、常量、自定义注解。
 *
 * <p>红线：不允许放任何业务逻辑与 Spring Web 业务代码；
 * common 不依赖 pojo/server，依赖方向为 server → pojo → common。
 */
package com.shiguang.bookstore.common;
