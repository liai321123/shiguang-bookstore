package com.shiguang.bookstore.common.result;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

/**
 * 分页统一响应（TDD §6.3）：{total, page, pageSize, list}
 * <p>
 * 纯容器，不带任何业务字段；列表接口一律返回 {@code PageResult<XxxVO>}。
 */
@Data
public class PageResult<T> {

    /** 总记录数：用基本类型 long，避免 MyBatis-Plus IPage#getTotal() 强转溢出 */
    private long total;

    /** 当前页码，从 1 开始 */
    private int page;

    /** 每页条数，最大 100 */
    private int pageSize;

    /** 当前页数据 */
    private List<T> list = new ArrayList<>();

    public PageResult() {
    }

    public PageResult(long total, int page, int pageSize, List<T> list) {
        this.total = total;
        this.page = page;
        this.pageSize = pageSize;
        this.list = list;
    }
}
