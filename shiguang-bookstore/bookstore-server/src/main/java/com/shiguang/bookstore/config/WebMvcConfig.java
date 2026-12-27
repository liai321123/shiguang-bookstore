package com.shiguang.bookstore.config;

import com.shiguang.bookstore.interceptor.JwtAuthInterceptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Paths;

@Configuration
public class WebMvcConfig implements WebMvcConfigurer {
    @Autowired
    private JwtAuthInterceptor jwtAuthInterceptor;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(jwtAuthInterceptor)
                .addPathPatterns("/api/**")//<--TODO 却前斜杠拦截器不会拦截
                .excludePathPatterns("/api/auth/login","/api/auth/register",
                        "/api/portal/**");//TODO 这里会拦截静态资源吗？若拦截了找到这里
    }

    /** 封面落盘目录（与 BookServiceImpl.uploadCover 共用同一个配置项） */
    @Value("${app.cover-dir:./uploads/covers}")
    private String coverDir;

    /**
     * /covers/** 静态映射：先查运行时上传目录（file:），未命中回落 classpath 内置图（default.jpg）。
     * /covers 不在 /api/** 下，不会被 JWT 拦截器拦截，门户/管理端都能直接访问。
     */
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String dir = Paths.get(coverDir).toAbsolutePath().normalize().toString();
        registry.addResourceHandler("/covers/**")
                .addResourceLocations("file:" + dir + "/", "classpath:/static/covers/");
    }

}
