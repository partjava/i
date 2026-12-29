package com.partjava.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    @org.springframework.context.annotation.Bean
    public org.springframework.boot.web.servlet.FilterRegistrationBean<AiBudget> budgetRegistration(AiBudget budget) {
        var bean = new org.springframework.boot.web.servlet.FilterRegistrationBean<>(budget);
        bean.setEnabled(false); // Registered only inside Spring Security, after JWT validation.
        return bean;
    }

    @org.springframework.context.annotation.Bean
    public org.springframework.boot.web.servlet.FilterRegistrationBean<TrafficAuditFilter> trafficAuditRegistration(TrafficAuditFilter filter) {
        var bean = new org.springframework.boot.web.servlet.FilterRegistrationBean<>(filter);
        bean.setEnabled(false); // Registered only inside Spring Security, after JWT validation.
        return bean;
    }

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, TrafficAuditFilter trafficAuditFilter, AiBudget budget) throws Exception {
        http
            // 禁用 CSRF，因为使用无状态的 JWT token
            .csrf(AbstractHttpConfigurer::disable)
            // 配置跨域
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            // 设定会话创建策略为无状态 (Stateless)
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            // 路由策略配置：显式放行公开只读与匿名可用功能，其余一律要求认证（默认拒绝）
            .authorizeHttpRequests(auth -> auth
                // 认证与找回密码流程
                .requestMatchers("/api/auth/**", "/api/forgot-password/**").permitAll()
                // 轻量匿名/登录页面访问埋点（不采集敏感信息）与本地回环封禁同步接口（控制器强制回环校验）
                .requestMatchers(HttpMethod.POST, "/api/stats/visit").permitAll()
                .requestMatchers(HttpMethod.GET, "/internal/traffic/blocked-ips").permitAll()
                // 公开只读内容：笔记广场、评论、图片、统计、搜索、课程中心、自定义课程、视频课程、题库、开源演示书架与公开用户主页
                .requestMatchers(HttpMethod.GET,
                    "/api/notes/**", "/api/comments/**", "/api/images/**", "/api/stats/**",
                    "/api/search/**", "/api/study/**", "/api/courses/**", "/api/video-courses/**",
                    "/api/challenges/**", "/api/star-challenges/**",
                    "/api/pdf-books/**", "/api/user/profile-by-id", "/api/user/vip-founders").permitAll()
                .requestMatchers(HttpMethod.HEAD, "/api/pdf-books/**").permitAll()
                // 极客小游戏接口允许游客体验（含开局与操作 POST）
                .requestMatchers("/api/game/**").permitAll()
                // AI 对话账号会话历史要求登录认证
                .requestMatchers("/api/ai/conversations/**").authenticated()
                // AI 对话（前端悬浮助手匿名可用，Next.js middleware 已做 IP 限流）
                .requestMatchers("/api/ai/**").permitAll()
                // 管理后台仅官方管理员 / CEO
                .requestMatchers("/api/admin/**").hasAnyRole("ADMIN", "OWNER")
                // 会员申请、顶级会员申请官方管理员及其余写操作与个人数据接口要求登录
                .requestMatchers("/api/vip/**", "/api/official-applications/**", "/api/video-courses/**", "/api/challenges/**", "/api/notes/**", "/api/comments/**",
                    "/api/user/**", "/api/challenge-drafts/**", "/api/execute-code/**",
                    "/api/pdf-books/**", "/api/courses/**").authenticated()
                // 默认拒绝：未显式放行的路径一律需要认证（替换原 anyRequest().permitAll()）
                .anyRequest().authenticated()
            )
            // 未登录或 Token 过期访问受保护资源时统一返回 401，便于前端拦截器识别并清理失效会话
            .exceptionHandling(ex -> ex.authenticationEntryPoint(
                (request, response, authException) ->
                    response.sendError(jakarta.servlet.http.HttpServletResponse.SC_UNAUTHORIZED, "未登录或登录状态已过期")
            ))
            // 注册 JWT 过滤器在密码校验过滤器之前
            .addFilterBefore(jwtAuthenticationFilter, org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class)
            .addFilterAfter(trafficAuditFilter, JwtAuthenticationFilter.class)
            .addFilterAfter(budget, TrafficAuditFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        // 允许的来源：开发端口、partjava 主域名以及 pyigpt 独立域名（支持 http 与 https）
        configuration.setAllowedOriginPatterns(List.of(
            "http://localhost:*",
            "http://127.0.0.1:*",
            "https://*.partjava.com",
            "http://*.partjava.com",
            "https://partjava.com",
            "http://partjava.com",
            "https://*.pyigpt.com",
            "http://*.pyigpt.com",
            "https://pyigpt.com",
            "http://pyigpt.com"
        ));
        configuration.setAllowedMethods(List.of("GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Requested-With", "Range", "X-Execution-Id"));
        configuration.setExposedHeaders(List.of("Authorization", "Accept-Ranges", "Content-Range", "Content-Length"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
