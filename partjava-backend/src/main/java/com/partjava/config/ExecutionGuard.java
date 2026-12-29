package com.partjava.config;

import jakarta.servlet.http.*;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class ExecutionGuard implements WebMvcConfigurer, HandlerInterceptor {
    private static final String KEY = ExecutionGuard.class.getName();
    private final Set<String> active = ConcurrentHashMap.newKeySet();

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(this).addPathPatterns("/api/challenges/*/submit",
            "/api/challenges/*/run", "/api/star-challenges/*/submit-code", "/api/execute-code");
    }

    @Override
    public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler)
            throws java.io.IOException {
        if (!"POST".equals(req.getMethod())) return true;
        Object user = req.getAttribute("userId");
        String requestId = req.getHeader("X-Execution-Id");
        if (user == null && (requestId == null || !requestId.matches("[a-f0-9-]{36}"))) return true;
        String key = (user == null ? "guest:"+requestId : "user:"+user) + ":" + req.getRequestURI();
        if (!active.add(key)) {
            res.setStatus(429);
            res.setHeader("Retry-After", "3");
            res.setContentType("application/json;charset=UTF-8");
            res.getWriter().write("{\"status\":\"SYSTEM_BUSY\",\"message\":\"已有任务正在执行，请稍后再试\"}");
            return false;
        }
        req.setAttribute(KEY, key);
        return true;
    }

    @Override
    public void afterCompletion(HttpServletRequest req, HttpServletResponse res, Object handler, Exception ex) {
        if (req.getAttribute(KEY) instanceof String key) active.remove(key);
    }
}
