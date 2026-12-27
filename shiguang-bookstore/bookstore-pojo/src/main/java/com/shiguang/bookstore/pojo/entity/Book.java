package com.shiguang.bookstore.pojo.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;
import java.io.Serializable;

/**
 * 图书(Book)实体类
 * <p>
 * 对应表 book（schema.sql §5.3.3）。字段 NOT NULL 约束如下：
 * <pre>
 * 【插入时必须赋值】（数据库无默认值，缺了直接报错）
 *   - isbn            : ISBN，唯一（uk_isbn_deleted）
 *   - title           : 书名
 *
 * 【业务上必须赋值】（数据库有默认值兜底，但业务要求显式提供）
 *   - categoryId      : 分类 id（默认 0 无业务意义，导入时校验分类存在且启用）
 *   - price           : 售价（默认 0.00，业务要求非空且 >= 0）
 *   - stockBorrow     : 可借库存（默认 0）
 *   - stockSale       : 可售库存（默认 0）
 *
 * 【可不赋值，用数据库/后端默认值】
 *   - warningThreshold: 预警阈值（默认 5）
 *   - status          : 上下架状态（默认 ON_SHELF）
 *   - avgRating       : 冗余均分（默认 0.0，由评论模块维护）
 *   - reviewCount     : 冗余评论数（默认 0，由评论模块维护）
 *
 * 【框架自动管理，禁止手动赋值】
 *   - id              : 自增主键
 *   - createTime / updateTime : 数据库 CURRENT_TIMESTAMP 自动维护
 *   - isDeleted       : 逻辑删除标记（默认 0）
 *
 * 【可为 null】
 *   author / publisher / publishYear / tags / cover / description /
 *   catalog / trialContent / purchaseDate
 * </pre>
 *
 * @author makejava
 * @since 2026-10-08 20:30:11
 */
public class Book implements Serializable {
    private static final long serialVersionUID = 689564870620395742L;

    /**
     * 自增主键：IdType.AUTO 交给数据库自增（同 Category，禁用 MP 默认雪花 ASSIGN_ID）
     */
    @TableId(type = IdType.AUTO)
    private Long id;
/**
     * ISBN
     */
    private String isbn;
/**
     * 书名
     */
    private String title;
/**
     * 作者
     */
    private String author;
/**
     * 出版社
     */
    private String publisher;
/**
     * 出版年份（健康度新鲜度）
     */
    private Integer publishYear;
/**
     * 分类 id
     */
    private Long categoryId;
/**
     * 内容标签，逗号分隔
     */
    private String tags;

/**
     * 简介
     */
    private String description;

    /**
     * 封面 URL
     */
    private String cover;
/**
     * 目录
     */
    private String catalog;
/**
     * 试读章节（M2）
     */
    private String trialContent;
/**
     * 售价（元）
     */
    private BigDecimal price;//TODO 这里实体Book不应使用Double类型定义“金额”(原因：这是Easy Code犯的错，看到数据库字段为Double就照搬)
/**
     * 可借库存（借/还只动它）
     */
    private Integer stockBorrow;
/**
     * 可售库存（下单/入库只动它）
     */
    private Integer stockSale;
/**
     * 库存预警阈值
     */
    private Integer warningThreshold;
/**
     * 本店入库时间（新书排序）
     */
    //private Date purchaseDate;//TODO 不应使用Date类型(原因：Date类设计混乱，EasyCode兼顾兼容性，使用此远古Date，应使用新类LocalDate)
    private LocalDate purchaseDate;
/**
     * ON_SHELF/OFF_SHELF
     */
    private String status;
/**
     * 冗余均分 0-5
     */
    private Double avgRating;
/**
     * 冗余评论数
     */
    private Integer reviewCount;

    private Date createTime;

    private Date updateTime;

    private Integer isDeleted;


    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getIsbn() {
        return isbn;
    }

    public void setIsbn(String isbn) {
        this.isbn = isbn;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getAuthor() {
        return author;
    }

    public void setAuthor(String author) {
        this.author = author;
    }

    public String getPublisher() {
        return publisher;
    }

    public void setPublisher(String publisher) {
        this.publisher = publisher;
    }

    public Integer getPublishYear() {
        return publishYear;
    }

    public void setPublishYear(Integer publishYear) {
        this.publishYear = publishYear;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(Long categoryId) {
        this.categoryId = categoryId;
    }

    public String getTags() {
        return tags;
    }

    public void setTags(String tags) {
        this.tags = tags;
    }

    public String getCover() {
        return cover;
    }

    public void setCover(String cover) {
        this.cover = cover;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getCatalog() {
        return catalog;
    }

    public void setCatalog(String catalog) {
        this.catalog = catalog;
    }

    public String getTrialContent() {
        return trialContent;
    }

    public void setTrialContent(String trialContent) {
        this.trialContent = trialContent;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public Integer getStockBorrow() {
        return stockBorrow;
    }

    public void setStockBorrow(Integer stockBorrow) {
        this.stockBorrow = stockBorrow;
    }

    public Integer getStockSale() {
        return stockSale;
    }

    public void setStockSale(Integer stockSale) {
        this.stockSale = stockSale;
    }

    public Integer getWarningThreshold() {
        return warningThreshold;
    }

    public void setWarningThreshold(Integer warningThreshold) {
        this.warningThreshold = warningThreshold;
    }

    public LocalDate getPurchaseDate() {
        return purchaseDate;
    }

    public void setPurchaseDate(LocalDate purchaseDate) {
        this.purchaseDate = purchaseDate;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Double getAvgRating() {
        return avgRating;
    }

    public void setAvgRating(Double avgRating) {
        this.avgRating = avgRating;
    }

    public Integer getReviewCount() {
        return reviewCount;
    }

    public void setReviewCount(Integer reviewCount) {
        this.reviewCount = reviewCount;
    }

    public Date getCreateTime() {
        return createTime;
    }

    public void setCreateTime(Date createTime) {
        this.createTime = createTime;
    }

    public Date getUpdateTime() {
        return updateTime;
    }

    public void setUpdateTime(Date updateTime) {
        this.updateTime = updateTime;
    }

    public Integer getIsDeleted() {
        return isDeleted;
    }

    public void setIsDeleted(Integer isDeleted) {
        this.isDeleted = isDeleted;
    }

}

