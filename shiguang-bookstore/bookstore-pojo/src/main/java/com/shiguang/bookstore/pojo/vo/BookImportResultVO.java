package com.shiguang.bookstore.pojo.vo;

import lombok.Data;

import java.util.List;

@Data
public class BookImportResultVO {
    private int total;
    private int successCount;
    private int failCount;
    private List<BookImportErrorVO> errors;
}
