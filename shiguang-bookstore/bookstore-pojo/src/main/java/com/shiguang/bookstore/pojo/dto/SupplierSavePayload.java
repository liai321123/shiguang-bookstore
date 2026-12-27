package com.shiguang.bookstore.pojo.dto;

import lombok.Data;

@Data
public class SupplierSavePayload {
    private String name;
    private String contact;
    private String phone;
    private String address;
    private String remark;
}
