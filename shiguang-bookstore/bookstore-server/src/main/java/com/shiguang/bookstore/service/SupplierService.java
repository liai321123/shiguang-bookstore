package com.shiguang.bookstore.service;

import com.shiguang.bookstore.common.result.PageResult;
import com.shiguang.bookstore.pojo.dto.SupplierSavePayload;
import com.shiguang.bookstore.pojo.vo.SupplierVO;

public interface SupplierService {
    PageResult<SupplierVO> list(int page, int pageSize, String keyword);
    SupplierVO get(long id);
    SupplierVO create(SupplierSavePayload payload);
    SupplierVO update(long id, SupplierSavePayload payload);
    void delete(long id);
}
