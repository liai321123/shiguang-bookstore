package com.shiguang.bookstore.pojo.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import lombok.Data;

import java.util.Date;
import java.io.Serializable;
import java.util.List;

/**
 * 图书分类树(Category)实体类
 *
 * @author makejava
 * @since 2026-10-10 16:48:44
 */
@Data
public class Category implements Serializable {
    private static final long serialVersionUID = 278775902786772014L;

    /**
     * 自增主键：IdType.AUTO 交给数据库自增。
     * 不标注时 MP 默认 ASSIGN_ID（雪花算法）会生成 19 位主键，并把表的自增计数器顶飞
     */
    @TableId(type = IdType.AUTO)
    private Long id;
/**
     * 父分类 id，0=根
     */
    private Long parentId;
/**
     * 分类名
     */
    private String name;
/**
     * 排序
     */
    private Integer sort;
/**
     * 1 启用 0 停用
     */
    private Integer status;

    private Date createTime;

    private Date updateTime;

    private Integer isDeleted;



    public Category() {
    }


}

