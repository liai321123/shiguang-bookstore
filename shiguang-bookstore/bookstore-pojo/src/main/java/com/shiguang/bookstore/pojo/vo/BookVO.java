package com.shiguang.bookstore.pojo.vo;

import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/**
 * 图书列表/详情基础字段（TDD §6.6 BookVO）。
 * <p>
 * 只暴露契约字段，不包含 isDeleted/createTime/updateTime 等内部字段。
 * id 与 categoryId 为 Long，由全局 Jackson 配置序列化为字符串（TDD §6.5）。
 */
@Data
public class BookVO {
    private Long id;
    private String isbn;
    private String title;
    private String author;
    private String publisher;
    private Integer publishYear;
    private Long categoryId;
    /** 非表字段：由 service 关联 category 表填充 */
    private String categoryName;
    /** 接口契约为数组；数据库 book.tags 是逗号分隔 VARCHAR，由 service 做 split/join */
    private List<String> tags;
    private String cover;
    private BigDecimal price;
    private Integer stockBorrow;
    private Integer stockSale;
    private String status;
    private Double avgRating;
    private Integer reviewCount;
}
