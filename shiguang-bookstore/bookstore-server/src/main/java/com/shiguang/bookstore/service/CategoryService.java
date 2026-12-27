package com.shiguang.bookstore.service;

import com.shiguang.bookstore.pojo.entity.Category;
import com.shiguang.bookstore.pojo.vo.CategoryVO;

import java.util.List;


public interface CategoryService {
    /**
     * 全量分类树：返回一级分类节点（parentId=0），子节点通过 children 递归嵌套（TDD §9.1）
     */
    List<CategoryVO> buildCategoryTree();

    CategoryVO addCategory(Category category);

    CategoryVO updateCategory(long id, Category category);

    void moveCategory(long id, long targetParentId, Integer sort);

    void deleteCategory(long id);
}
