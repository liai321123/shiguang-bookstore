package com.shiguang.bookstore.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * 全局 CORS 跨域配置
 *
 * <p>开发期前端走 Vite proxy（5173/5174 → 8080）本不会跨域；本配置用于兜底：
 * <ul>
 *   <li>联调时浏览器/Postman 直接访问 8080</li>
 *   <li>生产期前后端不同源（如 portal.shiguang.com ↔ api.shiguang.com）</li>
 *   <li>SSE 流式接口（AI 荐书）的预检 OPTIONS</li>
 * </ul>
 *
 * <p>允许的源通过 application.yml 的 {@code shiguang.cors.allowed-origins} 注入，
 * 默认覆盖两个本地前端端口。
 */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    /**
     * 注入的允许来源列表，逗号分隔。
     * 默认值见 application.yml；未配置时使用本注解默认值。
     */
    @Value("${shiguang.cors.allowed-origins:http://localhost:5173,http://localhost:5174}")
    private String allowedOrigins;

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        // 拦截 /api/** 所有后端接口（按 TDD §6.2 URL 前缀）
        registry.addMapping("/api/**")
                // 多个源用逗号分隔，拆成数组传入
                .allowedOrigins(allowedOrigins.split(","))
                // RESTful 全方法放行；OPTIONS 预检也走这里
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                // 所有请求头放行（含 Authorization）
                .allowedHeaders("*")
                // 暴露后端自定义响应头给前端 JS（按需扩展）
                .exposedHeaders("Authorization", "Content-Disposition")
                // 允许携带 Cookie / Authorization（前端 axios 默认会带 token）
                .allowCredentials(true)
                // 预检结果缓存 1 小时，减少 OPTIONS 请求
                .maxAge(3600);
    }
}
