package com.shiguang.bookstore.pojo.vo;

import lombok.Data;
import lombok.EqualsAndHashCode;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * 图书详情（TDD §6.6）：在 BookVO 基础上追加详情字段。
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class BookDetailVO extends BookVO {
    private String description;
    private String catalog;
    private String trialContent;
    private Integer warningThreshold;
    private LocalDate purchaseDate;
    /** 相似图书推荐（M2 能力，M1 返回空数组，保持契约类型稳定） */
    private List<BookVO> similarBooks = new ArrayList<>();
}
