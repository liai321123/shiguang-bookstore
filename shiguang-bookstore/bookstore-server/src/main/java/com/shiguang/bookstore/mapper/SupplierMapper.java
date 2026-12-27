package com.shiguang.bookstore.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.shiguang.bookstore.pojo.entity.Supplier;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface SupplierMapper extends BaseMapper<Supplier> {
    @org.apache.ibatis.annotations.Select("SELECT COUNT(*) FROM purchase WHERE supplier_id = #{supplierId}")
    long countPurchases(Long supplierId);
}
