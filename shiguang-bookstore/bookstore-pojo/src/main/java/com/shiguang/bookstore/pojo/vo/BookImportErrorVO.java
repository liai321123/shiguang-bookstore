package com.shiguang.bookstore.pojo.vo;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BookImportErrorVO {
    private int row;
    private String isbn;
    private String title;
    private String reason;
}
