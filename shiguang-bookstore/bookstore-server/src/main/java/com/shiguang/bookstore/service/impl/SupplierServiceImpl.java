package com.shiguang.bookstore.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.shiguang.bookstore.common.exception.BusinessException;
import com.shiguang.bookstore.common.result.PageResult;
import com.shiguang.bookstore.mapper.SupplierMapper;
import com.shiguang.bookstore.pojo.dto.SupplierSavePayload;
import com.shiguang.bookstore.pojo.entity.Supplier;
import com.shiguang.bookstore.pojo.vo.SupplierVO;
import com.shiguang.bookstore.service.SupplierService;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SupplierServiceImpl implements SupplierService {
    private final SupplierMapper mapper;

    public SupplierServiceImpl(SupplierMapper mapper) { this.mapper = mapper; }

    @Override
    public PageResult<SupplierVO> list(int page, int pageSize, String keyword) {
        int current = Math.max(page, 1);
        int size = pageSize < 1 || pageSize > 100 ? 10 : pageSize;
        LambdaQueryWrapper<Supplier> query = new LambdaQueryWrapper<Supplier>()
                .eq(Supplier::getIsDeleted, 0).orderByDesc(Supplier::getId);
        if (keyword != null && !keyword.isBlank()) query.like(Supplier::getName, keyword.trim());
        IPage<Supplier> result = mapper.selectPage(new Page<>(current, size), query);
        List<SupplierVO> list = result.getRecords().stream().map(this::toVO).toList();
        return new PageResult<>(result.getTotal(), current, size, list);
    }

    @Override
    public SupplierVO get(long id) { return toVO(require(id)); }

    @Override
    public SupplierVO create(SupplierSavePayload payload) {
        validate(payload);
        Supplier supplier = fromPayload(payload);
        supplier.setIsDeleted(0);
        mapper.insert(supplier);
        return toVO(supplier);
    }

    @Override
    public SupplierVO update(long id, SupplierSavePayload payload) {
        validate(payload);
        Supplier supplier = require(id);
        Supplier replacement = fromPayload(payload);
        replacement.setId(id);
        replacement.setIsDeleted(supplier.getIsDeleted());
        mapper.updateById(replacement);
        return toVO(require(id));
    }

    @Override
    public void delete(long id) {
        require(id);
        if (mapper.countPurchases(id) > 0) throw new BusinessException(400, "供应商存在采购记录，不能删除");
        Supplier supplier = new Supplier();
        supplier.setId(id);
        supplier.setIsDeleted(1);
        mapper.updateById(supplier);
    }

    private Supplier require(long id) {
        Supplier supplier = mapper.selectOne(new LambdaQueryWrapper<Supplier>()
                .eq(Supplier::getId, id).eq(Supplier::getIsDeleted, 0));
        if (supplier == null) throw new BusinessException(404, "供应商不存在");
        return supplier;
    }

    private void validate(SupplierSavePayload payload) {
        if (payload == null || payload.getName() == null || payload.getName().isBlank())
            throw new BusinessException(400, "供应商名称不能为空");
    }

    private Supplier fromPayload(SupplierSavePayload payload) {
        Supplier supplier = new Supplier();
        supplier.setName(payload.getName().trim());
        supplier.setContact(payload.getContact());
        supplier.setPhone(payload.getPhone());
        supplier.setAddress(payload.getAddress());
        supplier.setRemark(payload.getRemark());
        return supplier;
    }

    private SupplierVO toVO(Supplier supplier) {
        SupplierVO vo = new SupplierVO();
        vo.setId(supplier.getId());
        vo.setName(supplier.getName());
        vo.setContact(supplier.getContact());
        vo.setPhone(supplier.getPhone());
        vo.setAddress(supplier.getAddress());
        vo.setRemark(supplier.getRemark());
        return vo;
    }
}
