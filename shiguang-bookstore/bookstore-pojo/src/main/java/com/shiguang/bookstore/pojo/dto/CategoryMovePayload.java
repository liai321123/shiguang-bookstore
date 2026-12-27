package com.shiguang.bookstore.pojo.dto;

import lombok.Data;

@Data
public class CategoryMovePayload {
    private Long targetParentId;
    private Integer sort;
}
