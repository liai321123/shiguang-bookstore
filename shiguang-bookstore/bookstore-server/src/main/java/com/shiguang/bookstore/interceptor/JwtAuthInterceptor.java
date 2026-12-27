package com.shiguang.bookstore.interceptor;

import com.shiguang.bookstore.common.utils.JwtUtil;
import com.shiguang.bookstore.pojo.vo.Result;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;

@Component
public class JwtAuthInterceptor implements HandlerInterceptor {

    @Autowired
    private JwtUtil jwtUtil;

    // Boot 4 使用 Jackson 3（tools.jackson 包），com.fasterxml.jackson 不在类路径
    @Autowired
    private ObjectMapper objectMapper;

    /**
     * 拦截无JWT/无效JWT的请求，公开接口（登录等）在 WebMvcConfig 中排除放行
     */
    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        
        //1,获取请求头中的token
        String header = request.getHeader(JwtUtil.AUTH_HEADER);
        String token = jwtUtil.extractToken(header);

        //2,请求无JWT令牌——>拦截
        if (token == null) {
            return reject(response, 401, "未登录，请先登录");
        }
        //3,JWT令牌异常（签名错误/已过期/格式非法）——>拦截
        if(!jwtUtil.validateToken(token)){
            return reject(response, 401, "登录已过期，请重新登录");
        }
        //4,JWT携带负载ROLE不为ADMIN——>403（token本身有效，只是权限不足）
        String role = jwtUtil.getRole(token);
        if (!"ADMIN".equals(role)){
            return reject(response, 403, "无权限访问");
        }

        //5,校验通过，将payload载入请求属性
        request.setAttribute("uid", jwtUtil.getUid(token));
        request.setAttribute("role", role);

        return true;
    }

    /**
     * 鉴权失败统一返回：HTTP 401/403 + {code, message} JSON body。
     * 只 setStatus(401) 不写 body 的话，前端 axios 走 error 分支拿不到任何信息，
     * 无法区分"未登录"和"权限不足"，也无法触发自动登出跳转。
     * 前端 error 拦截器按 status 处理：401 清登录态跳登录，403 仅提示。
     */
    private boolean reject(HttpServletResponse response, int code, String message) throws IOException {
        response.setStatus(code);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write(objectMapper.writeValueAsString(Result.fail(code, message)));
        return false;
    }
}
