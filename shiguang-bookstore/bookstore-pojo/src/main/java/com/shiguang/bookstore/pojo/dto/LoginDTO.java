package com.shiguang.bookstore.pojo.dto;

import lombok.Data;

/**
 * 登录入参（TDD §7.3 {@code POST /api/auth/login}）。
 */
@Data
public class LoginDTO {

    /** 用户名 */
    private String username;

    /** 明文密码（HTTPS 传输；后端 BCrypt 校验，不存明文） */
    private String password;
}
