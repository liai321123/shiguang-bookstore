package com.shiguang.bookstore.config;

import org.springframework.boot.jackson.autoconfigure.JsonMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tools.jackson.databind.module.SimpleModule;
import tools.jackson.databind.ser.std.ToStringSerializer;

/**
 * Jackson 全局序列化规则（TDD §6.5）。
 */
@Configuration
public class JacksonConfig {

    /**
     * 所有 Long 型 id 统一序列化为字符串，避免 JS Number 精度丢失。
     * <p>
     * 只注册包装类型 Long：PageResult.total 是基本类型 long，仍输出数字，符合分页契约。
     */
    @Bean
    public JsonMapperBuilderCustomizer longIdToStringCustomizer() {
        return builder -> builder.addModule(new SimpleModule("long-id-to-string")
                .addSerializer(Long.class, ToStringSerializer.instance));
    }
}
