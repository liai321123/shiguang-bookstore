package com.shiguang.bookstore.handler;

import com.shiguang.bookstore.common.exception.BusinessException;
import com.shiguang.bookstore.pojo.vo.Result;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * 全局异常处理器（TDD §4.5）：Service/Controller 抛出的异常统一转成 Result 响应体。
 *
 * <p>约定：</p>
 * <ul>
 *   <li>业务可预期异常（BusinessException）：HTTP 200 + {@code Result.fail(code, message)}，
 *       message 原样返回给前端展示（前端拦截器按 body.code!==0 弹 toast）</li>
 *   <li>未捕获异常：HTTP 500 + "系统繁忙"，堆栈只记日志不外泄；
 *       带 500 状态码是为了让 blob 下载类请求（导出/模板）仍走 axios 错误分支，
 *       避免 200+JSON 被当成正常文件保存</li>
 * </ul>
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    /** 业务异常：错误信息原样返回给前端 */
    @ExceptionHandler(BusinessException.class)
    public Result<Void> handleBusinessException(BusinessException e) {
        log.warn("业务异常: code={}, message={}", e.getCode(), e.getMessage());
        return Result.fail(e.getCode(), e.getMessage());
    }

    /** 兜底：未预期异常不外泄细节，仅记日志 */
    @ExceptionHandler(Exception.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public Result<Void> handleUnexpected(Exception e) {
        log.error("未捕获异常", e);
        return Result.fail(500, "系统繁忙");
    }
}
