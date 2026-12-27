package com.shiguang.bookstore.pojo.dto;

public class BookQueryDTO {
    private int page;
    private int pageSize;
    private String keyword;
    private String categoryId;
    private String status;

    public BookQueryDTO() {
    }

    public BookQueryDTO(int page, int pageSize, String keyword, String categoryId, String status) {
        this.page = page;
        this.pageSize = pageSize;
        this.keyword = keyword;
        this.categoryId = categoryId;
        this.status = status;
    }

    public int getPage() {
        return page;
    }

    public void setPage(int page) {
        this.page = page;
    }

    public int getPageSize() {
        return pageSize;
    }

    public void setPageSize(int pageSize) {
        this.pageSize = pageSize;
    }

    public String getKeyword() {
        return keyword;
    }

    public void setKeyword(String keyword) {
        this.keyword = keyword;
    }

    public String getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(String categoryId) {
        this.categoryId = categoryId;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
