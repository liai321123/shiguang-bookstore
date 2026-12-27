package com.shiguang.bookstore.pojo.dto;

import lombok.Data;

@Data
public class CategoryUpdatePayload {
    private String name;
    private Integer sort;
}
