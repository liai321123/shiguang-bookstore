package com.shiguang.bookstore.common.utils;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

/**
 * JWT 工具类（TDD §4.7：HS256 无状态鉴权，管理端/用户端共用）。
 *
 * <p>载荷约定：
 * <ul>
 *     <li>{@code uid}：用户 ID（Long）</li>
 *     <li>{@code role}：角色（{@code READER} / {@code ADMIN}）</li>
 *     <li>{@code iat} / {@code exp}：签发时间 / 过期时间（默认 7 天）</li>
 * </ul>
 *
 * <p>注意：Payload 仅做 Base64Url 编码，任何人可解码查看，
 * 因此令牌中不得放入密码、手机号等敏感信息。
 */
@Component
public class JwtUtil {

    /** 自定义声明：用户 ID */
    public static final String CLAIM_UID = "uid";

    /** 自定义声明：角色 */
    public static final String CLAIM_ROLE = "role";

    /** 请求头中令牌的前缀 */
    public static final String TOKEN_PREFIX = "Bearer ";

    /** 携带令牌的请求头名称 */
    public static final String AUTH_HEADER = "Authorization";

    /** HS256 要求密钥至少 256 位（32 字节） */
    private static final int MIN_SECRET_BYTES = 32;

    private static final long MILLIS_PER_DAY = 24L * 60 * 60 * 1000;

    /** 签名密钥（来自 application.yml / 环境变量，绝不硬编码） */
    @Value("${jwt.secret}")
    private String secret;

    /** 令牌有效期（天），默认 7 天（TDD §4.7） */
    @Value("${jwt.expire-days:7}")
    private long expireDays;

    /** 由 secret 派生的 HMAC 密钥，初始化后复用，避免每次请求重复构造 */
    private SecretKey secretKey;

    //该注解表示创建对象时自动执行一次该方法
    @PostConstruct
    public void init() {
        byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException(
                    "jwt.secret 长度不足：HS256 要求密钥至少 32 字节（256 位），当前仅 "
                            + keyBytes.length + " 字节");
        }
        this.secretKey = Keys.hmacShaKeyFor(keyBytes);
    }

    // ==================== 签发 ====================

    /**
     * 生成 JWT。
     *
     * @param uid  用户 ID
     * @param role 角色（READER / ADMIN）
     * @return 签名后的紧凑序列化令牌字符串
     */
    public String generateToken(Long uid, String role) {
        Date now = new Date();
        Date expiration = new Date(now.getTime() + expireDays * MILLIS_PER_DAY);
        return Jwts.builder()
                .claim(CLAIM_UID, uid)
                .claim(CLAIM_ROLE, role)
                .issuedAt(now)
                .expiration(expiration)
                .signWith(secretKey) // 传入 SecretKey，算法按密钥长度自动选为 HS256
                .compact();
    }

    // ==================== 解析与验证 ====================

    /**
     * 解析令牌并返回载荷。
     *
     * <p>该方法一步完成「验签 + 过期校验」，任何一项不通过都会抛出
     * {@link JwtException} 的子类（如签名错误、令牌过期、格式非法），
     * 调用方（拦截器/全局异常处理）应捕获后转为 401 响应。
     *
     * @param token 不带 "Bearer " 前缀的原始令牌
     * @return 载荷声明
     */
    public Claims parseToken(String token) {
        return Jwts.parser()
                .verifyWith(secretKey) // 必须与签发时使用同一把密钥
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    /**
     * 校验令牌是否有效（签名正确且未过期、格式合法）。
     *
     * @return true 有效；false 已过期/被篡改/格式错误
     */
    public boolean validateToken(String token) {
        try {
            parseToken(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    /**
     * 从令牌中取出用户 ID。
     *
     * <p>JSON 数字反序列化后可能是 Integer 或 Long，统一按 Number 转换，
     * 避免大 ID 场景下的类型转换异常。
     */
    public Long getUid(String token) {
        Number uid = parseToken(token).get(CLAIM_UID, Number.class);
        return uid == null ? null : uid.longValue();
    }

    /** 从令牌中取出角色（READER / ADMIN）。 */
    public String getRole(String token) {
        return parseToken(token).get(CLAIM_ROLE, String.class);
    }

    // ==================== 请求头处理 ====================

    /**
     * 从 Authorization 请求头中提取原始令牌。
     *
     * @param authHeader 请求头值，形如 {@code Bearer eyJhbG...}
     * @return 去掉前缀后的令牌；请求头缺失或格式不对时返回 {@code null}
     */
    public String extractToken(String authHeader) {
        if (authHeader != null && authHeader.startsWith(TOKEN_PREFIX)) {
            return authHeader.substring(TOKEN_PREFIX.length());
        }
        return null;
    }
}
