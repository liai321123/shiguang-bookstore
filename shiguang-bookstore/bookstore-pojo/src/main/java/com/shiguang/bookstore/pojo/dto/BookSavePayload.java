package com.shiguang.bookstore.pojo.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/**
 * 图书新增/编辑请求体（TDD §9 BookVO 编辑字段集）。
 * <p>
 * tags 按契约为数组；写库前由 service 转成逗号分隔字符串。
 */
@Data
public class BookSavePayload {
    private String isbn;
    private String title;
    private String author;
    private String publisher;
    private Integer publishYear;
    private Long categoryId;
    private List<String> tags;
    private String cover;
    private String description;
    private String catalog;
    private String trialContent;
    private BigDecimal price;
    private Integer stockBorrow;
    private Integer stockSale;
    private Integer warningThreshold;
    private String status;
}
