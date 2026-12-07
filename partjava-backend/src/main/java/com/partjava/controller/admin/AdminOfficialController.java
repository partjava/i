package com.partjava.controller.admin;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.partjava.common.api.ApiResponse;
import com.partjava.entity.User;
import com.partjava.repository.UserMapper;
import lombok.Data;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@Slf4j
@RestController
@RequestMapping("/api/admin/officials")
@PreAuthorize("hasAnyRole('ADMIN', 'OWNER')")
public class AdminOfficialController {

    private final UserMapper userMapper;
    private final JdbcTemplate jdbcTemplate;
    private final AdminStatsController adminStatsController;

    public AdminOfficialController(
            UserMapper userMapper,
            JdbcTemplate jdbcTemplate,
            AdminStatsController adminStatsController) {
        this.userMapper = userMapper;
        this.jdbcTemplate = jdbcTemplate;
        this.adminStatsController = adminStatsController;
    }

    private boolean isCallerCeo() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getAuthorities() == null) return false;
        return auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_OWNER".equalsIgnoreCase(a.getAuthority()));
    }

    private User getCurrentCeoUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "未登录");
        }
        User u = userMapper.selectOne(new LambdaQueryWrapper<User>().eq(User::getUsername, auth.getName()));
        if (u == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "账号不存在");
        }
        return u;
    }

    private Map<String, Object> toSafeOfficialView(User u) {
        boolean hasPermanentVip = (u.getVip() != null && u.getVip() == 1)
                && (u.getVipLevel() != null && u.getVipLevel() >= 3);
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", u.getId());
        item.put("username", u.getUsername());
        item.put("nickname", u.getNickname());
        item.put("email", u.getEmail());
        item.put("role", u.getRole());
        item.put("status", u.getStatus());
        item.put("underlyingVipLevel", u.getVipLevel() != null ? u.getVipLevel() : 0);
        item.put("hasPermanentVip", hasPermanentVip);
        item.put("createdAt", u.getCreatedAt());
        item.put("updatedAt", u.getUpdatedAt());
        item.put("sharedTopVip", true);
        return item;
    }

    /**
     * 查询唯一官方顶级管理员 (CEO) 与全体官方管理员 (ADMIN)
     */
    @GetMapping
    public ApiResponse<Map<String, Object>> listOfficials() {
        List<User> staff = userMapper.selectList(
                new LambdaQueryWrapper<User>()
                        .in(User::getRole, "OWNER", "ADMIN")
                        .orderByAsc(User::getId)
        );

        Map<String, Object> ceo = null;
        List<Map<String, Object>> admins = new ArrayList<>();
        for (User u : staff) {
            if ("OWNER".equalsIgnoreCase(u.getRole()) && ceo == null) {
                ceo = toSafeOfficialView(u);
            } else {
                admins.add(toSafeOfficialView(u));
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("ceo", ceo);
        result.put("admins", admins);
        result.put("adminCount", admins.size());
        result.put("canManage", isCallerCeo());
        return ApiResponse.success(result);
    }

    /**
     * 仅 CEO 可检索普通用户（含普通会员与非会员）并直接特别任命为官方管理员
     */
    @GetMapping("/candidates")
    @PreAuthorize("hasRole('OWNER')")
    public ApiResponse<List<Map<String, Object>>> searchCandidates(
            @RequestParam(required = false, defaultValue = "") String search) {
        String kw = search == null ? "" : search.trim();
        LambdaQueryWrapper<User> query = new LambdaQueryWrapper<User>()
                .eq(User::getRole, "USER")
                .eq(User::getStatus, "ACTIVE");

        if (!kw.isEmpty()) {
            Long exactId = null;
            if (kw.matches("\\d+")) {
                try {
                    exactId = Long.parseLong(kw);
                } catch (NumberFormatException ignored) {
                }
            }
            final Long uid = exactId;
            query.and(q -> {
                q.like(User::getUsername, kw)
                        .or().like(User::getEmail, kw)
                        .or().like(User::getNickname, kw);
                if (uid != null) {
                    q.or().eq(User::getId, uid);
                }
            });
        }

        query.orderByDesc(User::getCreatedAt).last("LIMIT 20");
        List<User> list = userMapper.selectList(query);
        List<Map<String, Object>> out = new ArrayList<>();
        for (User u : list) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", u.getId());
            item.put("username", u.getUsername());
            item.put("nickname", u.getNickname());
            item.put("email", u.getEmail());
            item.put("vipLevel", u.getVipLevel() != null ? u.getVipLevel() : 0);
            item.put("createdAt", u.getCreatedAt());
            out.add(item);
        }
        return ApiResponse.success(out);
    }

    /**
     * 仅 CEO 可直接任命官方管理员（保留原 vip/vipLevel 底表不擦除：在任期间共享顶级权益，一旦撤销即刻打回原身份）
     */
    @PostMapping("/{userId}/appoint")
    @PreAuthorize("hasRole('OWNER')")
    public ApiResponse<Map<String, Object>> appointOfficialAdmin(@PathVariable Long userId) {
        User target = userMapper.selectById(userId);
        if (target == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "对应的用户账号不存在");
        }
        if ("OWNER".equalsIgnoreCase(target.getRole())) {
            throw new IllegalArgumentException("该账号已是唯一官方顶级管理员 (CEO)");
        }
        if ("BANNED".equalsIgnoreCase(target.getStatus())) {
            throw new IllegalArgumentException("已封禁账号无法任命为官方管理员，请先解封");
        }
        if ("ADMIN".equalsIgnoreCase(target.getRole())) {
            throw new IllegalArgumentException("该账号已经是官方管理员");
        }

        target.setRole("ADMIN");
        userMapper.updateById(target);

        String summary = "CEO 任命 @" + target.getUsername() + " (" + target.getEmail() + ") 为官方管理员";
        log.info(summary);
        if (adminStatsController != null) {
            adminStatsController.recordAuditLog("SUCCESS", summary);
        }
        return ApiResponse.success(toSafeOfficialView(target));
    }

    /**
     * 仅 CEO 可撤销官方管理员（不可撤销唯一 CEO；若原本为永久共创 VIP 则保留其 VIP3 身份，否则立即收回共享顶级权益）
     */
    @DeleteMapping("/{userId}")
    @PreAuthorize("hasRole('OWNER')")
    public ApiResponse<Map<String, Object>> revokeOfficialAdmin(@PathVariable Long userId) {
        User target = userMapper.selectById(userId);
        if (target == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "对应的官方管理员账号不存在");
        }
        if ("OWNER".equalsIgnoreCase(target.getRole()) || "example@qq.com".equalsIgnoreCase(target.getEmail())) {
            throw new IllegalArgumentException("官方顶级管理员 (CEO) 账号受系统最高保护，不可撤销");
        }
        if (!"ADMIN".equalsIgnoreCase(target.getRole())) {
            throw new IllegalArgumentException("该账号当前不是官方管理员");
        }

        boolean hadPermanentVip = (target.getVip() != null && target.getVip() == 1)
                && (target.getVipLevel() != null && target.getVipLevel() >= 3);
        target.setRole("USER");
        userMapper.updateById(target);

        String summary = hadPermanentVip
                ? "CEO 撤销 @" + target.getUsername() + " 的官方管理员职务（其原永久共创 VIP3 标志与权益保留不变）"
                : "CEO 开除并撤销 @" + target.getUsername() + " 的官方管理员身份（共享顶级权限已立即收回）";
        log.info(summary);
        if (adminStatsController != null) {
            adminStatsController.recordAuditLog("WARN", summary);
        }
        return ApiResponse.success(Map.of("retainedPermanentVip", hadPermanentVip));
    }

    // ==================== 顶级会员 -> 官方管理员申请审批 ====================

    @GetMapping("/applications")
    public ApiResponse<Map<String, Object>> listOfficialApplications(
            @RequestParam(required = false) String status) {
        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (status != null && !status.trim().isEmpty()) {
            where.append(" AND a.status = ?");
            params.add(status.trim().toUpperCase());
        }

        List<Map<String, Object>> records = jdbcTemplate.queryForList(
                "SELECT a.id, a.user_id AS userId, a.reason, a.contact, a.status, a.reviewer_id AS reviewerId, " +
                        "a.reviewer_name AS reviewerName, a.review_note AS reviewNote, a.reviewed_at AS reviewedAt, " +
                        "a.created_at AS createdAt, u.username, u.name AS nickname, u.email, u.role AS userRole, u.vip_level AS vipLevel " +
                        "FROM admin_applications a LEFT JOIN users u ON a.user_id = u.id" + where +
                        " ORDER BY CASE a.status WHEN 'PENDING' THEN 0 ELSE 1 END ASC, a.created_at DESC, a.id DESC LIMIT 100",
                params.toArray()
        );

        long pendingCount = 0L;
        try {
            Long cnt = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM admin_applications WHERE status = 'PENDING'", Long.class);
            if (cnt != null) pendingCount = cnt;
        } catch (Exception ignored) {
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("records", records);
        result.put("pendingCount", pendingCount);
        result.put("canManage", isCallerCeo());
        return ApiResponse.success(result);
    }

    @PostMapping("/applications/{id}/approve")
    @PreAuthorize("hasRole('OWNER')")
    public ApiResponse<Map<String, Object>> approveOfficialApplication(
            @PathVariable Long id,
            @RequestBody(required = false) ReviewAdminAppReq req) {
        User ceo = getCurrentCeoUser();
        List<Map<String, Object>> found = jdbcTemplate.queryForList(
                "SELECT id, user_id AS userId, status FROM admin_applications WHERE id = ? LIMIT 1", id);
        if (found.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "未找到对应的管理员申请记录");
        }
        Map<String, Object> app = found.get(0);
        if (!"PENDING".equalsIgnoreCase(String.valueOf(app.get("status")))) {
            throw new IllegalArgumentException("该申请已处理，无法重复审批");
        }

        Long targetUserId = ((Number) app.get("userId")).longValue();
        User applicant = userMapper.selectById(targetUserId);
        if (applicant == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "申请人账号不存在");
        }
        if ("OWNER".equalsIgnoreCase(applicant.getRole())) {
            throw new IllegalArgumentException("不能对 CEO 账号执行此操作");
        }

        applicant.setRole("ADMIN");
        userMapper.updateById(applicant);

        String reviewNote = (req != null && req.getReviewNote() != null && !req.getReviewNote().isBlank())
                ? req.getReviewNote().trim()
                : "CEO 已审核通过并任命为官方管理员";

        jdbcTemplate.update(
                "UPDATE admin_applications SET status = 'APPROVED', reviewer_id = ?, reviewer_name = 'CEO', review_note = ?, reviewed_at = NOW() WHERE id = ?",
                ceo.getId(), reviewNote, id
        );

        if (adminStatsController != null) {
            adminStatsController.recordAuditLog("SUCCESS", "CEO 审批通过顶级会员 @" + applicant.getUsername() + " 的官方管理员申请 (#" + id + ")");
        }
        return ApiResponse.success(Map.of("id", id, "status", "APPROVED"));
    }

    @PostMapping("/applications/{id}/reject")
    @PreAuthorize("hasRole('OWNER')")
    public ApiResponse<Map<String, Object>> rejectOfficialApplication(
            @PathVariable Long id,
            @RequestBody(required = false) ReviewAdminAppReq req) {
        User ceo = getCurrentCeoUser();
        List<Map<String, Object>> found = jdbcTemplate.queryForList(
                "SELECT id, user_id AS userId, status FROM admin_applications WHERE id = ? LIMIT 1", id);
        if (found.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "未找到对应的管理员申请记录");
        }
        Map<String, Object> app = found.get(0);
        if (!"PENDING".equalsIgnoreCase(String.valueOf(app.get("status")))) {
            throw new IllegalArgumentException("该申请已处理，无法重复审批");
        }

        String reviewNote = (req != null && req.getReviewNote() != null && !req.getReviewNote().isBlank())
                ? req.getReviewNote().trim()
                : "暂未通过官方管理员申请";

        jdbcTemplate.update(
                "UPDATE admin_applications SET status = 'REJECTED', reviewer_id = ?, reviewer_name = 'CEO', review_note = ?, reviewed_at = NOW() WHERE id = ?",
                ceo.getId(), reviewNote, id
        );

        if (adminStatsController != null) {
            adminStatsController.recordAuditLog("WARN", "CEO 驳回官方管理员申请 #" + id + "（理由：" + reviewNote + "）");
        }
        return ApiResponse.success(Map.of("id", id, "status", "REJECTED"));
    }

    @Data
    public static class ReviewAdminAppReq {
        private String reviewNote;
    }
}
