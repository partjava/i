package com.partjava.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.partjava.common.api.ApiResponse;
import com.partjava.common.util.VipAccessUtils;
import com.partjava.entity.User;
import com.partjava.repository.UserMapper;
import lombok.Data;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.*;

@RestController
@RequestMapping("/api/official-applications")
public class OfficialApplicationController {

    private final JdbcTemplate jdbcTemplate;
    private final UserMapper userMapper;

    public OfficialApplicationController(JdbcTemplate jdbcTemplate, UserMapper userMapper) {
        this.jdbcTemplate = jdbcTemplate;
        this.userMapper = userMapper;
    }

    private User getCurrentUser() {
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

    private boolean isTopVipMember(User user) {
        if (user == null || VipAccessUtils.isAdminOrOwner(user)) {
            return false;
        }
        return VipAccessUtils.getEffectiveVipLevel(user) >= 3;
    }

    @GetMapping("/mine")
    public ApiResponse<Map<String, Object>> getMyAdminApplicationStatus() {
        User user = getCurrentUser();
        boolean isOfficial = VipAccessUtils.isAdminOrOwner(user);
        boolean eligible = isTopVipMember(user);

        String reasonIfIneligible = "";
        if (isOfficial) {
            reasonIfIneligible = "您当前已经是官方管理团队成员（若被 CEO 撤销职务，将恢复原有普通账号权限）";
        } else if (!eligible) {
            reasonIfIneligible = "仅永久共创 VIP（顶级会员）有资格申请成为官方管理员；非顶级会员不可主动申请，仅可由 CEO 直接任命";
        }

        List<Map<String, Object>> applications = jdbcTemplate.queryForList(
                "SELECT id, user_id AS userId, reason, contact, status, reviewer_id AS reviewerId, reviewer_name AS reviewerName, " +
                        "review_note AS reviewNote, reviewed_at AS reviewedAt, created_at AS createdAt, updated_at AS updatedAt " +
                        "FROM admin_applications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 20",
                user.getId()
        );

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("eligible", eligible);
        result.put("isOfficial", isOfficial);
        result.put("reasonIfIneligible", reasonIfIneligible);
        result.put("applications", applications);
        return ApiResponse.success(result);
    }

    @PostMapping
    public ApiResponse<Map<String, Object>> submitAdminApplication(@RequestBody SubmitOfficialReq req) {
        User user = getCurrentUser();
        if (VipAccessUtils.isAdminOrOwner(user)) {
            throw new IllegalArgumentException("您已经是官方管理团队成员，无需重复申请");
        }
        if (!isTopVipMember(user)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "仅永久共创 VIP（顶级会员）有资格申请成为官方管理员；非顶级会员不可主动申请，仅可由 CEO 直接任命"
            );
        }

        Integer pendingCnt = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM admin_applications WHERE user_id = ? AND status = 'PENDING'",
                Integer.class,
                user.getId()
        );
        if (pendingCnt != null && pendingCnt > 0) {
            throw new IllegalArgumentException("您已有一条待 CEO 审批的官方管理员申请，请等待审批结果");
        }

        String reason = req.getReason() != null ? req.getReason().trim() : "";
        if (reason.isEmpty()) {
            throw new IllegalArgumentException("请简要说明申请成为官方管理员的理由或可协助维护的方向");
        }
        if (reason.length() > 480) {
            reason = reason.substring(0, 480);
        }
        String contact = req.getContact() != null ? req.getContact().trim() : "";
        if (contact.length() > 120) {
            contact = contact.substring(0, 120);
        }

        KeyHolder keyHolder = new GeneratedKeyHolder();
        final String finalReason = reason;
        final String finalContact = contact;
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO admin_applications (user_id, reason, contact, status) VALUES (?, ?, ?, 'PENDING')",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setInt(1, user.getId().intValue());
            ps.setString(2, finalReason);
            ps.setString(3, finalContact);
            return ps;
        }, keyHolder);

        long appId = Objects.requireNonNull(keyHolder.getKey()).longValue();
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT id, user_id AS userId, reason, contact, status, review_note AS reviewNote, reviewer_name AS reviewerName, reviewed_at AS reviewedAt, created_at AS createdAt " +
                        "FROM admin_applications WHERE id = ?",
                appId
        );
        return ApiResponse.success(rows.isEmpty() ? Map.of("id", appId, "status", "PENDING") : rows.get(0));
    }

    @Data
    public static class SubmitOfficialReq {
        private String reason;
        private String contact;
    }
}
