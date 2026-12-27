package com.shiguang.bookstore.mapper;

import com.shiguang.bookstore.pojo.entity.User;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

/**
 * 用户表 Mapper（复杂 SQL 后续放 {@code resources/mapper/UserMapper.xml}）。
 */
@Mapper
public interface UserMapper {

    /**
     * 按用户名查用户（登录校验用）。
     */
    @Select("select * from user where username = #{username} and is_deleted = 0")
    User getByUsername(String username);
}
