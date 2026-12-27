package com.shiguang.bookstore.pojo.dto;

import lombok.Data;

@Data
public class CategorySavePayload {
    private String name;
    private Long parentId;
    private Integer sort;
}
