package com.shiguang.bookstore.service;

import com.shiguang.bookstore.pojo.vo.Result;

public interface UserService {
    Result verifyUser(String username, String password);
}
