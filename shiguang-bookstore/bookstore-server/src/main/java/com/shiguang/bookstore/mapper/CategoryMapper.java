package com.shiguang.bookstore.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.shiguang.bookstore.pojo.entity.Category;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface CategoryMapper extends BaseMapper<Category> {
    @org.apache.ibatis.annotations.Select("SELECT COUNT(*) FROM book WHERE category_id = #{categoryId} AND is_deleted = 0")
    long selectCountBooks(Long categoryId);
}
