package com.shiguang.bookstore.controller.auth;

import com.shiguang.bookstore.pojo.dto.LoginDTO;
import com.shiguang.bookstore.pojo.vo.Result;
import com.shiguang.bookstore.service.impl.UserServiceImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 鉴权接口（TDD §7.2/§7.3：登录、登出）。
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserServiceImpl userService;

    /**
     * 账号密码登录（半成品）。
     *
     * <p>TODO（M1 账户域）：BCrypt 校验密码 → 校验账号状态/角色
     * → 签发 JWT，返回 {@code token + profile}，错误码 1001/1003。
     */
    @PostMapping("/login")
    public Result login(@RequestBody LoginDTO req) {
        return userService.verifyUser(req.getUsername(), req.getPassword());
    }
}
