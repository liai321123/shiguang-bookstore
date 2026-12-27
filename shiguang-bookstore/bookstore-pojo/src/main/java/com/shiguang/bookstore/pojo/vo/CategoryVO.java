package com.shiguang.bookstore.pojo.vo;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

/**
 * 分类树节点（TDD §9.1）：只暴露契约字段 id,name,parentId,sort,children。
 * <p>
 * id/parentId 用 Long，由全局 Jackson 配置序列化为字符串（TDD §4.4 / §6.5）。
 */
@Data
public class CategoryVO {
    private Long id;
    private Long parentId;
    private String name;
    private Integer sort;
    private List<CategoryVO> children = new ArrayList<>();

    public void addNode(CategoryVO categoryVO) {
        children.add(categoryVO);
    }
}
