package com.shiguang.bookstore.pojo.vo;

import lombok.Data;

@Data
public class Result<T> {
    private int code;
    private String message;
    private T data;

    public Result() {
    }

    public Result(int code, String message, T data) {
        this.code = code;
        this.message = message;
        this.data = data;
    }

    /** 成功响应（code=0） */
    public static <T> Result<T> success(T data) {
        return new Result<>(0, "success", data);
    }

    /** 失败响应（code 非 0） */
    public static <T> Result<T> fail(String message) {
        return new Result<>(1, message, null);
    }

    /** 失败响应（自定义 code） */
    public static <T> Result<T> fail(int code, String message) {
        return new Result<>(code, message, null);
    }

}
