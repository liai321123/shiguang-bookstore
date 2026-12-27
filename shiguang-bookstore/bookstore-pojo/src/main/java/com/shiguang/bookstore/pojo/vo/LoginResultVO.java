package com.shiguang.bookstore.pojo.vo;

import com.shiguang.bookstore.pojo.entity.User;
import lombok.Data;

/**
 * 登录出参（TDD §7.3）。
 *
 * <p>注意：当前为登录半成品，仅保留 code/message 两个字段；
 * M1 账户域实现时将改为 {@code token + profile} 结构，
 * 并统一由 common 模块的 {@code Result} 包装外层壳。
 */
@Data
public class LoginResultVO {
    private String token;
    private User profile;

    public LoginResultVO() {
    }

    public LoginResultVO(String token, User profile) {
        this.token = token;
        this.profile = profile;
    }
}
