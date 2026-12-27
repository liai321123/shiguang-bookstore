package com.shiguang.bookstore.controller.admin;

import com.shiguang.bookstore.pojo.dto.CategoryMovePayload;
import com.shiguang.bookstore.pojo.dto.CategorySavePayload;
import com.shiguang.bookstore.pojo.dto.CategoryUpdatePayload;
import com.shiguang.bookstore.pojo.entity.Category;
import com.shiguang.bookstore.pojo.vo.CategoryVO;
import com.shiguang.bookstore.pojo.vo.Result;
import com.shiguang.bookstore.service.CategoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class CategoryController {
    @Autowired
    private CategoryService categoryService;

    /**
     * 返回一级分类节点数组，子节点通过 children 递归嵌套（TDD §9.1）
     * @return
     */
    @GetMapping("admin/categories/tree")
    public Result<List<CategoryVO>> categoriesTree(){
        return Result.success(categoryService.buildCategoryTree());
    }

    /**
     * 增加一个新分类
     * @param category
     * @return
     */
    @PostMapping("admin/categories")
    public Result<CategoryVO> addCategory(@RequestBody CategorySavePayload payload){
        Category category = new Category();
        category.setName(payload.getName());
        category.setParentId(payload.getParentId());
        category.setSort(payload.getSort());
        return Result.success(categoryService.addCategory(category));
    }

    @PutMapping("admin/categories/{id}")
    public Result<CategoryVO> updateCategory(@RequestBody CategoryUpdatePayload payload,@PathVariable("id") long id){
        Category category = new Category();
        category.setName(payload.getName());
        category.setSort(payload.getSort());
        return Result.success(categoryService.updateCategory(id,category));
    }

    @PutMapping("admin/categories/{id}/move")
    public Result<Void> moveCategory(@RequestBody CategoryMovePayload payload,@PathVariable("id") long id){
        if (payload.getTargetParentId() == null) return Result.fail(400, "targetParentId 不能为空");
        categoryService.moveCategory(id,payload.getTargetParentId(),payload.getSort());
        return Result.success(null);
    }

    @DeleteMapping("admin/categories/{id}")
    public Result deleteCategory(@PathVariable("id") long id){
        categoryService.deleteCategory(id);
        return Result.success(null);
    }


}
