package com.shiguang.bookstore.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.shiguang.bookstore.common.exception.BusinessException;
import com.shiguang.bookstore.mapper.CategoryMapper;
import com.shiguang.bookstore.pojo.entity.Category;
import com.shiguang.bookstore.pojo.vo.CategoryVO;
import com.shiguang.bookstore.service.CategoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Service
public class CategoryServiceImpl implements CategoryService {

    @Autowired
    CategoryMapper categoryMapper;


    /**
     * 根据扁平数据构建树，返回一级分类节点数组（parentId=0），子节点挂在 children 下（TDD §9.1）
     *
     * @return
     */
    @Override
    public List<CategoryVO> buildCategoryTree() {
        //按 sort、id 升序取数，保证同级节点顺序与前端 sort 语义一致
        List<Category> categories = categoryMapper.selectList(
                new LambdaQueryWrapper<Category>()
                        .eq(Category::getIsDeleted, 0)
                        .orderByAsc(Category::getSort)
                        .orderByAsc(Category::getId));
        List<CategoryVO> categoryVOS = new ArrayList<>();
        //封装节点
        for (Category category : categories){
            CategoryVO categoryVO = new CategoryVO();
            // 契约：id/parentId 为 Long，交给全局 Jackson 序列化成字符串
            categoryVO.setId(category.getId());
            categoryVO.setName(category.getName());
            categoryVO.setParentId(category.getParentId() == null ? 0L : category.getParentId());
            categoryVO.setSort(category.getSort());

            categoryVOS.add(categoryVO);
        }

        // 契约：parentId=0 即一级分类，不返回虚拟根节点
        for (CategoryVO categoryVO_i : categoryVOS) {//n*n遍历
            for (CategoryVO categoryVO_j : categoryVOS){
                //Long 是包装类型，必须用 equals（== 比较引用，id 超过 127 后会静默失配丢孩子）
                if (categoryVO_i != categoryVO_j
                        && Objects.equals(categoryVO_i.getId(), categoryVO_j.getParentId())){
                    categoryVO_i.addNode(categoryVO_j);
                }
            }
        }

        List<CategoryVO> roots = new ArrayList<>();
        for (CategoryVO categoryVO : categoryVOS) {
            if (Long.valueOf(0L).equals(categoryVO.getParentId())) {
                roots.add(categoryVO);
            }
        }
        return roots;
    }

    @Override
    public CategoryVO addCategory(Category category) {
        validateCategoryPayload(category);
        validateParent(category.getParentId());
        category.setStatus(1);
        int i = categoryMapper.insert(category);
        if (i == 0) throw new BusinessException("新增分类失败");
        return toVO(category);
    }

    /**
     * 修改分类的属性
     *
     * @param id
     * @param category
     */
    @Override
    public CategoryVO updateCategory(long id, Category category) {
        Category current = requireCategory(id);
        if (category.getName() != null) {
            if (category.getName().isBlank()) throw new BusinessException(400, "分类名称不可为空");
            current.setName(category.getName().trim());
        }
        if (category.getSort() != null) current.setSort(category.getSort());
        categoryMapper.updateById(current);
        return toVO(current);
    }

    @Override
    public void moveCategory(long id, long targetParentId, Integer sort) {
        Category current = requireCategory(id);
        if (id == targetParentId || isDescendant(id, targetParentId)) {
            throw new BusinessException(2102, "目标父分类不能是自身或其子分类");
        }
        validateParent(targetParentId);
        current.setParentId(targetParentId);
        if (sort != null) current.setSort(sort);
        categoryMapper.updateById(current);
    }

    @Override
    public void deleteCategory(long id) {
        requireCategory(id);
        long children = categoryMapper.selectCount(new LambdaQueryWrapper<Category>()
                .eq(Category::getParentId, id).eq(Category::getIsDeleted, 0));
        Long books = categoryMapper.selectCountBooks(id);
        if (children > 0 || books > 0) throw new BusinessException(2103, "该分类下存在子分类或挂载图书");
        Category deleted = new Category();
        deleted.setId(id);
        deleted.setIsDeleted(1);
        categoryMapper.updateById(deleted);
    }

    private Category requireCategory(long id) {
        Category category = categoryMapper.selectOne(new LambdaQueryWrapper<Category>()
                .eq(Category::getId, id).eq(Category::getIsDeleted, 0));
        if (category == null) throw new BusinessException(2101, "分类不存在或已删除");
        return category;
    }

    private void validateParent(Long parentId) {
        if (parentId == null || parentId == 0L) return;
        requireCategory(parentId);
    }

    private boolean isDescendant(long ancestorId, long candidateId) {
        if (candidateId == 0L) return false;
        Category candidate = requireCategory(candidateId);
        Long parentId = candidate.getParentId();
        while (parentId != null && parentId != 0L) {
            if (parentId == ancestorId) return true;
            Category parent = categoryMapper.selectById(parentId);
            if (parent == null) return false;
            parentId = parent.getParentId();
        }
        return false;
    }

    private void validateCategoryPayload(Category category) {
        if (category == null || category.getName() == null || category.getName().isBlank()
                || category.getParentId() == null || category.getSort() == null) {
            throw new BusinessException(400, "父分类、分类名称和排序不能为空");
        }
        category.setName(category.getName().trim());
    }

    private CategoryVO toVO(Category category) {
        CategoryVO vo = new CategoryVO();
        vo.setId(category.getId());
        vo.setName(category.getName());
        vo.setParentId(category.getParentId() == null ? 0L : category.getParentId());
        vo.setSort(category.getSort());
        return vo;
    }
}
