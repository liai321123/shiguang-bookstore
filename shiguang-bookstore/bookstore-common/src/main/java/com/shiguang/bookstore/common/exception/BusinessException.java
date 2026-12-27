package com.shiguang.bookstore.common.exception;

import lombok.Getter;

/**
 * 业务可预期异常（TDD §4.5）：携带错误码与可直接展示给前端的 message，
 * 由 GlobalExceptionHandler 统一转为 Result 失败响应，不打 ERROR 日志。
 */
@Getter
public class BusinessException extends RuntimeException {

    /** 默认业务失败码：1（通用失败，仅用于前端展示 message） */
    public static final int DEFAULT_CODE = 1;

    private final int code;

    public BusinessException(String message) {
        this(DEFAULT_CODE, message);
    }

    public BusinessException(int code, String message) {
        super(message);
        this.code = code;
    }
}
