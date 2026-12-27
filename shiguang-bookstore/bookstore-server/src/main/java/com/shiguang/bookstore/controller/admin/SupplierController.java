package com.shiguang.bookstore.controller.admin;

import com.shiguang.bookstore.common.result.PageResult;
import com.shiguang.bookstore.pojo.dto.SupplierSavePayload;
import com.shiguang.bookstore.pojo.vo.Result;
import com.shiguang.bookstore.pojo.vo.SupplierVO;
import com.shiguang.bookstore.service.SupplierService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/suppliers")
public class SupplierController {
    private final SupplierService service;

    public SupplierController(SupplierService service) { this.service = service; }

    @GetMapping
    public Result<PageResult<SupplierVO>> list(@RequestParam(defaultValue = "1") int page,
                                               @RequestParam(defaultValue = "10") int pageSize,
                                               @RequestParam(required = false) String keyword) {
        return Result.success(service.list(page, pageSize, keyword));
    }

    @GetMapping("/{id}")
    public Result<SupplierVO> get(@PathVariable long id) { return Result.success(service.get(id)); }

    @PostMapping
    public Result<SupplierVO> create(@RequestBody SupplierSavePayload payload) { return Result.success(service.create(payload)); }

    @PutMapping("/{id}")
    public Result<SupplierVO> update(@PathVariable long id, @RequestBody SupplierSavePayload payload) {
        return Result.success(service.update(id, payload));
    }

    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable long id) {
        service.delete(id);
        return Result.success(null);
    }
}
