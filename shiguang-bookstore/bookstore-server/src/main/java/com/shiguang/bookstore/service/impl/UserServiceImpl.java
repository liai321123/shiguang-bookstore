package com.shiguang.bookstore.service.impl;

import com.shiguang.bookstore.common.utils.JwtUtil;
import com.shiguang.bookstore.mapper.UserMapper;
import com.shiguang.bookstore.pojo.dto.LoginDTO;
import com.shiguang.bookstore.pojo.entity.User;
import com.shiguang.bookstore.pojo.vo.LoginResultVO;
import com.shiguang.bookstore.pojo.vo.Result;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * 用户/账户领域服务（TDD §4.3：Service 是唯一事务边界）。
 */
@Service
public class UserServiceImpl{

    @Autowired
    private UserMapper userMapper;

    @Autowired
    JwtUtil jwtUtil = new JwtUtil();

    BCryptPasswordEncoder bCryptPasswordEncoder = new BCryptPasswordEncoder();

    /**
     * 校验用户名密码（半成品）。
     *
     * <p>TODO（M1 账户域）：对入参明文密码做 BCrypt 比对，
     * 校验 status=NORMAL、登录端角色匹配，失败抛业务异常（错误码 1001/1003）。
     *
     * @return
     */

    public Result verifyUser(String username, String password) {
        // TODO BCrypt 校验、状态/角色判断、签发 JWT
        User user = userMapper.getByUsername(username);
        if (user == null) return Result.fail(1001,"用户不存在！");//<--用户是否存在

        boolean result = bCryptPasswordEncoder.matches(password, user.getPassword());
        if (!result) return Result.fail(1001,"密码错误！");

        String status = user.getStatus();
        if (!"NORMAL".equals(status)) return Result.fail(1003,"账号异常，已被冻结或封禁！");

        String role = user.getRole();
        if(!"ADMIN".equals(role)) return Result.fail(403, "非管理员不可登录！");

        //签发JWT
        String token = jwtUtil.generateToken(user.getId(), user.getRole());
        LoginResultVO loginResultVO = new LoginResultVO();
        loginResultVO.setToken(token);
        loginResultVO.setProfile(user);

        return Result.success(loginResultVO);
    }
}
