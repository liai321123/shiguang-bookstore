package com.shiguang.bookstore.pojo.vo;

import lombok.Data;

@Data
public class SupplierVO {
    private Long id;
    private String name;
    private String contact;
    private String phone;
    private String address;
    private String remark;
}
