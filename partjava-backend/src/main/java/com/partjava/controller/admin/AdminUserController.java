package com.partjava.controller.admin;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.partjava.common.api.ApiResponse;
import com.partjava.entity.User;
import com.partjava.repository.UserMapper;
import lombok.Data;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    private final UserMapper userMapper;
    private final AdminStatsController adminStatsController;

    @Autowired
    public AdminUserController(UserMapper userMapper, AdminStatsController adminStatsController) {
        this.userMapper = userMapper;
        this.adminStatsController = adminStatsController;
    }

    /**
     * 分页查询全平台注册学员列表（支持用户名/邮箱/昵称/ID 搜索 + 角色/状态/VIP 筛选）
     */
    @GetMapping
    public ApiResponse<Page<User>> getUsersList(
            @RequestParam(value = "page", defaultValue = "1") Integer page,
            @RequestParam(value = "limit", defaultValue = "10") Integer limit,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "role", required = false) String role,
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "vipFilter", required = false) String vipFilter) {

        int safePage = Math.max(1, page != null ? page : 1);
        int safeLimit = Math.min(100, Math.max(1, limit != null ? limit : 10));
        Page<User> userPage = new Page<>(safePage, safeLimit);

        LambdaQueryWrapper<User> query = new LambdaQueryWrapper<User>()
                .last("ORDER BY CASE role WHEN 'OWNER' THEN 0 WHEN 'ADMIN' THEN 1 ELSE 2 END ASC, created_at DESC, id DESC");

        if (role != null && !role.trim().isEmpty()) {
            query.eq(User::getRole, role.trim().toUpperCase());
        }
        if (status != null && !status.trim().isEmpty()) {
            query.eq(User::getStatus, status.trim().toUpperCase());
        }

        if (vipFilter != null && !vipFilter.trim().isEmpty()) {
            String vf = vipFilter.trim().toUpperCase();
            LocalDateTime now = LocalDateTime.now();
            switch (vf) {
                case "VIP" -> query.ne(User::getRole, "OWNER").eq(User::getVip, 1)
                        .and(q -> q.isNull(User::getVipExpireTime).or().gt(User::getVipExpireTime, now));
                case "FREE" -> query.eq(User::getRole, "USER")
                        .and(q -> q.isNull(User::getVip)
                        .or().eq(User::getVip, 0)
                        .or().le(User::getVipExpireTime, now));
                case "VIP1" -> query.ne(User::getRole, "OWNER").eq(User::getVip, 1).eq(User::getVipLevel, 1)
                        .and(q -> q.isNull(User::getVipExpireTime).or().gt(User::getVipExpireTime, now));
                case "VIP2" -> query.ne(User::getRole, "OWNER").eq(User::getVip, 1).eq(User::getVipLevel, 2)
                        .and(q -> q.isNull(User::getVipExpireTime).or().gt(User::getVipExpireTime, now));
                case "VIP3" -> query.ne(User::getRole, "OWNER").eq(User::getVip, 1).eq(User::getVipLevel, 3)
                        .and(q -> q.isNull(User::getVipExpireTime).or().gt(User::getVipExpireTime, now));
                case "EXPIRING_SOON" -> query.ne(User::getRole, "OWNER").eq(User::getVip, 1)
                        .in(User::getVipLevel, 1, 2, 3)
                        .gt(User::getVipExpireTime, now)
                        .le(User::getVipExpireTime, now.plusDays(7));
                default -> {}
            }
        }

        if (search != null && !search.trim().isEmpty()) {
            String cleanSearch = search.trim();
            Long exactId = null;
            if (cleanSearch.matches("\\d+")) {
                try {
                    exactId = Long.parseLong(cleanSearch);
                } catch (NumberFormatException ignored) {
                }
            }
            final Long uidFilter = exactId;
            query.and(q -> {
                q.like(User::getUsername, cleanSearch)
                        .or().like(User::getEmail, cleanSearch)
                        .or().like(User::getNickname, cleanSearch);
                if (uidFilter != null) {
                    q.or().eq(User::getId, uidFilter);
                }
            });
        }

        userMapper.selectPage(userPage, query);
        if (userPage.getRecords() != null) {
            userPage.getRecords().forEach(u -> u.setPasswordHash(null));
        }
        return ApiResponse.success(userPage);
    }

    /**
     * 判断当前调用方是否为官方顶级管理员 (CEO / OWNER)
     */
    private boolean isCallerCeo() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getAuthorities() == null) {
            return false;
        }
        for (GrantedAuthority ga : auth.getAuthorities()) {
            if ("ROLE_OWNER".equalsIgnoreCase(ga.getAuthority())) {
                return true;
            }
        }
        return false;
    }

    /**
     * 获取当前登录调用方 User 实体
     */
    private User getCurrentCallerUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null || auth.getName().isBlank()) {
            return null;
        }
        return userMapper.selectOne(new LambdaQueryWrapper<User>().eq(User::getUsername, auth.getName()));
    }

    /**
     * 获取全站 VIP 运营看板与 VIP3 荣誉墙名单（剥离 CEO 及无 VIP 的官方管理员，保留原本即持有 VIP3 的官方管理员）
     */
    @GetMapping("/vip-summary")
    public ApiResponse<Map<String, Object>> getVipSummary() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime soon = now.plusDays(7);

        long totalUsers = userMapper.selectCount(null);
        long vipTotal = userMapper.selectCount(new LambdaQueryWrapper<User>()
                .ne(User::getRole, "OWNER")
                .eq(User::getVip, 1)
                .and(q -> q.isNull(User::getVipExpireTime).or().gt(User::getVipExpireTime, now)));
        long vip1 = userMapper.selectCount(new LambdaQueryWrapper<User>()
                .ne(User::getRole, "OWNER")
                .eq(User::getVip, 1).eq(User::getVipLevel, 1)
                .and(q -> q.isNull(User::getVipExpireTime).or().gt(User::getVipExpireTime, now)));
        long vip2 = userMapper.selectCount(new LambdaQueryWrapper<User>()
                .ne(User::getRole, "OWNER")
                .eq(User::getVip, 1).eq(User::getVipLevel, 2)
                .and(q -> q.isNull(User::getVipExpireTime).or().gt(User::getVipExpireTime, now)));
        long vip3 = userMapper.selectCount(new LambdaQueryWrapper<User>()
                .ne(User::getRole, "OWNER")
                .eq(User::getVip, 1).eq(User::getVipLevel, 3)
                .and(q -> q.isNull(User::getVipExpireTime).or().gt(User::getVipExpireTime, now)));
        long expiringSoon = userMapper.selectCount(new LambdaQueryWrapper<User>()
                .ne(User::getRole, "OWNER")
                .eq(User::getVip, 1)
                .in(User::getVipLevel, 1, 2, 3)
                .gt(User::getVipExpireTime, now)
                .le(User::getVipExpireTime, soon));
        long expired = userMapper.selectCount(new LambdaQueryWrapper<User>()
                .ne(User::getRole, "OWNER")
                .eq(User::getVip, 1)
                .in(User::getVipLevel, 1, 2, 3)
                .le(User::getVipExpireTime, now));

        List<User> founderUsers = userMapper.selectList(new LambdaQueryWrapper<User>()
                .ne(User::getRole, "OWNER")
                .eq(User::getVip, 1)
                .eq(User::getVipLevel, 3)
                .and(q -> q.isNull(User::getVipExpireTime).or().gt(User::getVipExpireTime, now))
                .orderByDesc(User::getUpdatedAt));
        List<Map<String, Object>> founders = new ArrayList<>();
        for (User u : founderUsers) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", u.getId());
            item.put("username", u.getUsername());
            item.put("nickname", u.getNickname());
            item.put("email", u.getEmail());
            item.put("role", u.getRole());
            item.put("updatedAt", u.getUpdatedAt());
            founders.add(item);
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalUsers", totalUsers);
        summary.put("vipTotal", vipTotal);
        summary.put("vip1", vip1);
        summary.put("vip2", vip2);
        summary.put("vip3", vip3);
        summary.put("expiringSoon", expiringSoon);
        summary.put("expired", expired);
        summary.put("founders", founders);
        return ApiResponse.success(summary);
    }

    /**
     * 变更指定用户的身份角色、账号状态或 VIP 档位与有效期（支持自定义天数与顺延）
     */
    @PutMapping("/{id}/role")
    @org.springframework.transaction.annotation.Transactional(isolation = org.springframework.transaction.annotation.Isolation.READ_COMMITTED)
    public ApiResponse<Map<String, Object>> updateUserRoleAndStatus(
            @PathVariable("id") Integer userId,
            @RequestBody UpdateUserRoleReq req) {

        User user = userMapper.lockAccount(userId);
        if (user == null) {
            throw new IllegalArgumentException("对应的学员账号不存在");
        }

        User caller = getCurrentCallerUser();
        if (caller != null && caller.getId() != null && caller.getId().equals(user.getId())) {
            if (req.getStatus() != null && "BANNED".equalsIgnoreCase(req.getStatus().trim())) {
                throw new IllegalArgumentException("不可封禁当前登录的自己");
            }
            if (req.getRole() != null && !req.getRole().trim().isEmpty()
                    && !req.getRole().trim().equalsIgnoreCase(user.getRole())) {
                throw new IllegalArgumentException("不可修改当前登录账号自己的角色");
            }
        }

        if ("OWNER".equalsIgnoreCase(user.getRole())) {
            boolean downgradingRole = req.getRole() != null && !req.getRole().trim().isEmpty()
                    && !"OWNER".equalsIgnoreCase(req.getRole().trim());
            boolean banningOwner = req.getStatus() != null
                    && "BANNED".equalsIgnoreCase(req.getStatus().trim());
            if (downgradingRole || banningOwner) {
                throw new IllegalArgumentException("官方顶级管理员 (CEO) 账号受系统保护，不可降权或封禁");
            }
        }

        if (("ADMIN".equalsIgnoreCase(user.getRole()) || "OWNER".equalsIgnoreCase(user.getRole()))
                && req.getStatus() != null && !req.getStatus().trim().isEmpty()
                && !isCallerCeo()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "仅官方顶级管理员 (CEO) 可封禁或解封官方管理员账号");
        }

        boolean updated = false;
        var patch = new com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper<User>()
                .eq(User::getId, user.getId());
        List<String> changeNotes = new ArrayList<>();

        if (req.getRole() != null && !req.getRole().trim().isEmpty()) {
            String role = req.getRole().trim().toUpperCase();
            String currentRole = user.getRole() != null ? user.getRole().trim().toUpperCase() : "USER";
            if (!role.equals(currentRole) && !isCallerCeo()) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "仅官方顶级管理员 (CEO) 可任免官方管理员");
            }
            if ("OWNER".equals(role) && !"OWNER".equals(currentRole)) {
                throw new IllegalArgumentException("全站仅允许存在唯一的官方顶级管理员 (CEO)");
            }
            if ("USER".equals(role) || "ADMIN".equals(role)
                    || ("OWNER".equals(role) && "OWNER".equals(currentRole))) {
                user.setRole(role);
                patch.set(User::getRole, role);
                updated = true;
                changeNotes.add("角色->" + role);
            } else {
                throw new IllegalArgumentException("非法的身份角色值");
            }
        }

        if (req.getStatus() != null && !req.getStatus().trim().isEmpty()) {
            String status = req.getStatus().trim().toUpperCase();
            if ("ACTIVE".equals(status) || "BANNED".equals(status)) {
                user.setStatus(status);
                patch.set(User::getStatus, status);
                updated = true;
                changeNotes.add("状态->" + status);
            } else {
                throw new IllegalArgumentException("非法的账号状态值");
            }
        }

        boolean isOwnerTarget = "OWNER".equalsIgnoreCase(user.getRole());
        boolean isAdminTarget = "ADMIN".equalsIgnoreCase(user.getRole());
        boolean hasUnderlyingVip = user.getVip() != null && user.getVip() == 1
                && user.getVipLevel() != null && user.getVipLevel() > 0;
        if ((req.getVipLevel() != null && req.getVipLevel() > 0) || req.getExtendDays() != null) {
            if (isOwnerTarget) {
                throw new IllegalArgumentException("官方顶级管理员 (CEO) 独立于普通会员体系，无需单独开通 VIP");
            }
            if (isAdminTarget && !hasUnderlyingVip) {
                throw new IllegalArgumentException("CEO 特任的官方管理员已在任共享全站顶级权益，与普通会员身份独立，无需单独开通 VIP");
            }
        }
        if (req.getVipLevel() != null && req.getVipLevel() > 0 && !isCallerCeo()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "仅官方顶级管理员 (CEO) 可授予或变更会员权益");
        }

        LocalDateTime now = LocalDateTime.now();
        if (req.getVipLevel() != null) {
            int level = req.getVipLevel();
            if (level < 0 || level > 3) {
                throw new IllegalArgumentException("非法的 VIP 等级值 (仅支持 0-3)");
            }
            user.setVipLevel(level);
            if (level == 0) {
                user.setVip(0);
                user.setVipExpireTime(null);
                changeNotes.add("VIP->取消");
            } else if (level == 3) {
                user.setVip(1);
                // VIP3 永久共创保持 vip_expire_time = null，避免 MySQL TIMESTAMP 2038 溢出
                user.setVipExpireTime(null);
                changeNotes.add("VIP->VIP3(永久)");
            } else {
                user.setVip(1);
                if (req.getExtendDays() != null) {
                    int addDays = Math.max(1, Math.min(3650, req.getExtendDays()));
                    LocalDateTime base = (user.getVipExpireTime() != null && user.getVipExpireTime().isAfter(now))
                            ? user.getVipExpireTime()
                            : now;
                    user.setVipExpireTime(base.plusDays(addDays));
                    changeNotes.add("VIP->VIP" + level + "(顺延" + addDays + "天)");
                } else {
                    int days = req.getVipDays() != null ? Math.max(1, Math.min(3650, req.getVipDays())) : 90;
                    user.setVipExpireTime(now.plusDays(days));
                    changeNotes.add("VIP->VIP" + level + "(" + days + "天)");
                }
            }
            updated = true;
        } else if (req.getExtendDays() != null) {
            int currentLevel = user.getVipLevel() != null ? user.getVipLevel() : 0;
            if (currentLevel == 3) {
                throw new IllegalArgumentException("永久共创会员无需续期");
            }
            if (currentLevel == 0) {
                throw new IllegalArgumentException("该账号当前为普通用户，请先选择体验或进阶 VIP 档位");
            }
            int addDays = Math.max(1, Math.min(3650, req.getExtendDays()));
            LocalDateTime base = (user.getVipExpireTime() != null && user.getVipExpireTime().isAfter(now))
                    ? user.getVipExpireTime()
                    : now;
            user.setVip(1);
            user.setVipExpireTime(base.plusDays(addDays));
            updated = true;
            changeNotes.add("VIP" + currentLevel + " 续期 +" + addDays + "天");
        }

        if (updated) {
            if (req.getVipLevel() != null || req.getExtendDays() != null) {
                patch.set(User::getVip, user.getVip())
                        .set(User::getVipLevel, user.getVipLevel())
                        .set(User::getVipExpireTime, user.getVipExpireTime());
            }
            patch.set(User::getUpdatedAt, LocalDateTime.now());
            userMapper.update(null, patch);
            String summary = "更新学员 @" + user.getUsername() + " (#" + userId + "): " + String.join(", ", changeNotes);
            log.info(summary);
            if (adminStatsController != null) {
                adminStatsController.recordAuditLog("SUCCESS", summary);
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", user.getId());
        result.put("role", user.getRole());
        result.put("status", user.getStatus());
        result.put("vip", user.getVip());
        result.put("vipLevel", user.getVipLevel());
        result.put("vipExpireTime", user.getVipExpireTime());
        return ApiResponse.success(result);
    }

    @Data
    public static class UpdateUserRoleReq {
        private String role;
        private String status;
        private Integer vipLevel;
        private Integer vipDays;
        private Integer extendDays;
    }
}
