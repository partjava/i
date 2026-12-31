package com.partjava.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.partjava.common.api.ApiResponse;
import com.partjava.common.util.VipAccessUtils;
import com.partjava.controller.admin.AdminStatsController;
import com.partjava.entity.User;
import com.partjava.repository.UserMapper;
import lombok.Data;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.util.*;

@RestController
public class VipApplicationController {

    private final JdbcTemplate jdbcTemplate;
    private final UserMapper userMapper;
    private final com.partjava.service.VipReviewService reviews;
    private final AdminStatsController adminStatsController;

    public VipApplicationController(
            JdbcTemplate jdbcTemplate,
            UserMapper userMapper,
            com.partjava.service.VipReviewService reviews,
            AdminStatsController adminStatsController) {
        this.jdbcTemplate = jdbcTemplate;
        this.userMapper = userMapper;
        this.reviews = reviews;
        this.adminStatsController = adminStatsController;
    }

    private User getCurrentAuthenticatedUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null || "anonymousUser".equals(auth.getName())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "请先登录后再操作");
        }
        User user = userMapper.selectOne(new LambdaQueryWrapper<User>().eq(User::getUsername, auth.getName()));
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "当前账号不存在或登录状态已失效");
        }
        return user;
    }

    private boolean isCallerCeo(Authentication auth) {
        if (auth == null || auth.getAuthorities() == null) return false;
        return auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_OWNER".equalsIgnoreCase(a.getAuthority()));
    }

    // ==================== 学员端：提交与查看个人会员申请 ====================

    @PostMapping("/api/vip/applications")
    @org.springframework.transaction.annotation.Transactional(isolation = org.springframework.transaction.annotation.Isolation.READ_COMMITTED)
    public ApiResponse<Map<String, Object>> submitApplication(@RequestBody SubmitApplicationReq req) {
        User user = userMapper.lockAccount(getCurrentAuthenticatedUser().getId());
        if (VipAccessUtils.isAdminOrOwner(user)) {
            throw new IllegalArgumentException("您当前为官方管理账号，已自动共享全站顶级会员权益，无需申请");
        }
        int targetLevel = req.getTargetLevel() != null ? req.getTargetLevel() : 0;
        if (targetLevel < 1 || targetLevel > 3) {
            throw new IllegalArgumentException("请选择有效的会员申请档位 (1-3)");
        }

        int currentEffective = VipAccessUtils.getEffectiveVipLevel(user);
        if (currentEffective >= targetLevel) {
            throw new IllegalArgumentException("您当前已拥有【" + VipAccessUtils.getTierName(currentEffective) + "】及以上有效权益，无需重复申请同档位或低档位");
        }

        Integer pendingCnt = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM vip_applications WHERE user_id = ? AND status = 'PENDING'",
                Integer.class,
                user.getId()
        );
        if (pendingCnt != null && pendingCnt > 0) {
            throw new IllegalArgumentException("您已有一条待 CEO 审批的会员申请，请等待审批结果后再提交新申请");
        }

        String reason = req.getReason() != null ? req.getReason().trim() : "";
        if (reason.isEmpty()) {
            throw new IllegalArgumentException("请简要填写申请理由或学习用途");
        }
        if (reason.length() > 480) {
            reason = reason.substring(0, 480);
        }
        String contact = req.getContact() != null ? req.getContact().trim() : "";
        if (contact.length() > 120) {
            contact = contact.substring(0, 120);
        }
        Integer requestedDays = targetLevel == 3 ? null : 90;

        KeyHolder keyHolder = new GeneratedKeyHolder();
        final String finalReason = reason;
        final String finalContact = contact;
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO vip_applications (user_id, target_level, requested_days, reason, contact, status) VALUES (?, ?, ?, ?, ?, 'PENDING')",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setInt(1, user.getId().intValue());
            ps.setInt(2, targetLevel);
            if (requestedDays == null) {
                ps.setNull(3, java.sql.Types.INTEGER);
            } else {
                ps.setInt(3, requestedDays);
            }
            ps.setString(4, finalReason);
            ps.setString(5, finalContact);
            return ps;
        }, keyHolder);

        long appId = Objects.requireNonNull(keyHolder.getKey()).longValue();
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT id, user_id AS userId, target_level AS targetLevel, requested_days AS requestedDays, reason, contact, status, review_note AS reviewNote, reviewer_name AS reviewerName, reviewed_at AS reviewedAt, created_at AS createdAt FROM vip_applications WHERE id = ?",
                appId
        );
        return ApiResponse.success(rows.isEmpty() ? Map.of("id", appId, "status", "PENDING") : rows.get(0));
    }

    @GetMapping("/api/vip/applications/mine")
    public ApiResponse<List<Map<String, Object>>> listMyApplications() {
        User user = getCurrentAuthenticatedUser();
        List<Map<String, Object>> list = jdbcTemplate.queryForList(
                "SELECT id, user_id AS userId, target_level AS targetLevel, requested_days AS requestedDays, reason, contact, status, review_note AS reviewNote, reviewer_name AS reviewerName, reviewed_at AS reviewedAt, created_at AS createdAt, updated_at AS updatedAt " +
                        "FROM vip_applications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 20",
                user.getId()
        );
        return ApiResponse.success(list);
    }

    // ==================== 管理端：查看申请列表 & 仅 CEO 同意/驳回 ====================

    @GetMapping("/api/admin/vip-applications")
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER')")
    public ApiResponse<Map<String, Object>> listAdminApplications(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int limit,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search) {
        int safePage = Math.max(1, page);
        int safeLimit = Math.min(100, Math.max(1, limit));
        int offset = (safePage - 1) * safeLimit;

        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (status != null && !status.trim().isEmpty()) {
            where.append(" AND a.status = ?");
            params.add(status.trim().toUpperCase());
        }
        if (search != null && !search.trim().isEmpty()) {
            String kw = "%" + search.trim() + "%";
            where.append(" AND (u.username LIKE ? OR u.email LIKE ? OR u.name LIKE ? OR a.reason LIKE ? OR a.contact LIKE ?)");
            params.add(kw);
            params.add(kw);
            params.add(kw);
            params.add(kw);
            params.add(kw);
        }

        Long total = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM vip_applications a LEFT JOIN users u ON a.user_id = u.id" + where,
                Long.class,
                params.toArray()
        );

        List<Object> listParams = new ArrayList<>(params);
        listParams.add(safeLimit);
        listParams.add(offset);

        List<Map<String, Object>> records = jdbcTemplate.queryForList(
                "SELECT a.id, a.user_id AS userId, a.target_level AS targetLevel, a.requested_days AS requestedDays, " +
                        "a.reason, a.contact, a.status, a.reviewer_id AS reviewerId, a.reviewer_name AS reviewerName, " +
                        "a.review_note AS reviewNote, a.reviewed_at AS reviewedAt, a.created_at AS createdAt, " +
                        "u.username, u.name AS nickname, u.email, u.role AS userRole, u.vip_level AS currentVipLevel, u.vip_expire_time AS currentVipExpireTime " +
                        "FROM vip_applications a LEFT JOIN users u ON a.user_id = u.id" + where +
                        " ORDER BY CASE a.status WHEN 'PENDING' THEN 0 ELSE 1 END ASC, a.created_at DESC, a.id DESC LIMIT ? OFFSET ?",
                listParams.toArray()
        );

        long pendingCount = safeCount("SELECT COUNT(*) FROM vip_applications WHERE status = 'PENDING'");
        long approvedCount = safeCount("SELECT COUNT(*) FROM vip_applications WHERE status = 'APPROVED'");
        long rejectedCount = safeCount("SELECT COUNT(*) FROM vip_applications WHERE status = 'REJECTED'");

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("records", records);
        result.put("total", total != null ? total : 0L);
        result.put("pendingCount", pendingCount);
        result.put("approvedCount", approvedCount);
        result.put("rejectedCount", rejectedCount);
        result.put("canApprove", isCallerCeo(auth));
        return ApiResponse.success(result);
    }

    @PostMapping("/api/admin/vip-applications/{id}/approve")
    @PreAuthorize("hasRole('OWNER')")
    public ApiResponse<Map<String, Object>> approveApplication(
            @PathVariable Long id,
            @RequestBody(required = false) ReviewApplicationReq req) {
        User ceo = getCurrentAuthenticatedUser();
        var grant = reviews.approve(id, ceo, req == null ? null : req.getDays(),
                req == null ? null : req.getReviewNote());
        int finalLevel = grant.level();
        LocalDateTime expireTime = grant.expiry();
        String logMsg = "CEO 审批通过 @" + grant.username() + " 的 " + VipAccessUtils.getTierName(finalLevel) + " 申请 (#" + id + ")";
        if (adminStatsController != null) {
            adminStatsController.recordAuditLog("SUCCESS", logMsg);
        }

        return ApiResponse.success(Map.of(
                "id", id,
                "status", "APPROVED",
                "vipLevel", finalLevel,
                "vipExpireTime", expireTime != null ? expireTime.toString() : "PERMANENT"
        ));
    }

    @PostMapping("/api/admin/vip-applications/{id}/reject")
    @PreAuthorize("hasRole('OWNER')")
    public ApiResponse<Map<String, Object>> rejectApplication(
            @PathVariable Long id,
            @RequestBody(required = false) ReviewApplicationReq req) {
        User ceo = getCurrentAuthenticatedUser();
        String reviewNote = reviews.reject(id, ceo, req == null ? null : req.getReviewNote());
        if (adminStatsController != null) {
            adminStatsController.recordAuditLog("WARN", "CEO 驳回会员申请 #" + id + "（理由：" + reviewNote + "）");
        }

        return ApiResponse.success(Map.of("id", id, "status", "REJECTED"));
    }

    private long safeCount(String sql) {
        try {
            Long cnt = jdbcTemplate.queryForObject(sql, Long.class);
            return cnt != null ? cnt : 0L;
        } catch (Exception ignored) {
            return 0L;
        }
    }

    @Data
    public static class SubmitApplicationReq {
        private Integer targetLevel;
        private String reason;
        private String contact;
    }

    @Data
    public static class ReviewApplicationReq {
        private Integer days;
        private String reviewNote;
    }
}
