package com.shiguang.bookstore.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.serializer.GenericJacksonJsonRedisSerializer;
import org.springframework.data.redis.serializer.StringRedisSerializer;

/**
 * Redis 配置类
 * <p>
 * 连接池：Jedis（通过 application.yml spring.data.redis.jedis.pool 配置）
 * <br>
 * Key / HashKey  ——  StringRedisSerializer（可读字符串，避免二进制前缀）
 * <br>
 * Value / HashValue  ——  GenericJacksonJsonRedisSerializer（JSON + 类型元信息，反序列化可还原原始类型）
 * <p>
 * StringRedisTemplate 由 Spring Boot 自动配置，可直接 @Autowired 注入，
 * 适用于 Key-Value 均为 String 的场景（计数器、短期令牌等）。
 *
 * @author shiguang
 * @since 2026-11-06
 */
@Configuration
public class RedisConfig {

    /**
     * 自定义 RedisTemplate&lt;String, Object&gt;
     *
     * @param connectionFactory Spring Boot 根据 application.yml 自动创建的连接工厂（Jedis）
     * @return 配置好序列化器的 RedisTemplate
     */
    @Bean
    public RedisTemplate<String, Object> redisTemplate(RedisConnectionFactory connectionFactory) {
        RedisTemplate<String, Object> template = new RedisTemplate<>();
        template.setConnectionFactory(connectionFactory);

        StringRedisSerializer stringSerializer = new StringRedisSerializer();
        // GenericJacksonJsonRedisSerializer（Spring Data Redis 4.x 推荐）
        // 使用 tools.jackson，与 Spring Boot 4.x 主 Jackson 版本对齐；
        // 序列化时写入类型元信息，反序列化无需指定目标类型即可还原对象
        GenericJacksonJsonRedisSerializer jsonSerializer = GenericJacksonJsonRedisSerializer.builder().build();

        // Key 和 HashKey 使用字符串序列化
        template.setKeySerializer(stringSerializer);
        template.setHashKeySerializer(stringSerializer);

        // Value 和 HashValue 使用 JSON 序列化
        template.setValueSerializer(jsonSerializer);
        template.setHashValueSerializer(jsonSerializer);

        template.afterPropertiesSet();
        return template;
    }
}
