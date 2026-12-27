package com.shiguang.bookstore.pojo.vo;

import lombok.Data;

/**
 * 图书导出查询参数（TDD §6.6 / §9.1 第 9 项）
 * <p>
 * 对应接口：GET /api/admin/books/export
 * <p>
 * 所有字段均可空——全空时导出全量图书（建议加分页或行数上限，但 M1 先全量）。
 */
@Data
public class BookExportQueryVO {

    /** 书名 / 作者 / ISBN 模糊匹配（OR） */
    private String keyword;

    /** 分类筛选；为空时不按分类过滤 */
    private Long categoryId;

    /** 上下架状态：ON_SHELF / OFF_SHELF；为空时全量 */
    private String status;

    /** true 时仅导出库存低于预警阈值的图书（stock_borrow 或 stock_sale 低于 warning_threshold） */
    private Boolean lowStock;
}
