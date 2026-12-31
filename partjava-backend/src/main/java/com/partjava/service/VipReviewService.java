package com.partjava.service;

import com.partjava.common.util.VipAccessUtils;
import com.partjava.entity.User;
import com.partjava.repository.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(isolation = Isolation.READ_COMMITTED)
public class VipReviewService {
    private final JdbcTemplate jdbcTemplate;
    private final UserMapper userMapper;

    public record Grant(String username, int level, LocalDateTime expiry) {}

    public Grant approve(Long id, User ceo, Integer requestedDays, String note) {
        Map<String, Object> app = findApplicationByIdOrThrow(id);
        if (!"PENDING".equalsIgnoreCase(String.valueOf(app.get("status")))) {
            throw new IllegalArgumentException("该申请已处理，无法重复审批");
        }

        int targetUserId = ((Number) app.get("userId")).intValue();
        int targetLevel = ((Number) app.get("targetLevel")).intValue();
        User applicant = userMapper.lockAccount(targetUserId);
        if (applicant == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "申请人账号已不存在");
        }
        if (VipAccessUtils.isAdminOrOwner(applicant)) {
            throw new IllegalArgumentException("官方管理账号无需单独授予普通会员");
        }

        int currentLevel = VipAccessUtils.getEffectiveVipLevel(applicant);
        int finalLevel = Math.max(currentLevel, targetLevel);
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expireTime = null;
        if (finalLevel < 3) {
            int defaultDays = app.get("requestedDays") != null ? ((Number) app.get("requestedDays")).intValue() : 90;
            int days = (requestedDays != null) ? Math.max(1, Math.min(3650, requestedDays)) : defaultDays;
            LocalDateTime base = (applicant.getVipExpireTime() != null && applicant.getVipExpireTime().isAfter(now))
                    ? applicant.getVipExpireTime()
                    : now;
            expireTime = base.plusDays(days);
        }

        applicant.setVip(1);
        applicant.setVipLevel(finalLevel);
        applicant.setVipExpireTime(expireTime);
        userMapper.saveMembership(applicant);

        String reviewNote = (note != null && !note.isBlank())
                ? note.trim()
                : "CEO 已审核通过，会员权益立即生效";

        int changed = jdbcTemplate.update(
                "UPDATE vip_applications SET status = 'APPROVED', reviewer_id = ?, reviewer_name = 'CEO', review_note = ?, reviewed_at = NOW() WHERE id = ? AND status = 'PENDING'",
                ceo.getId(), reviewNote, id
        );
        if (changed != 1) throw new IllegalStateException("申请状态已变化");

        return new Grant(applicant.getUsername(), finalLevel, expireTime);
    }

    public String reject(Long id, User ceo, String note) {
        Map<String, Object> app = findApplicationByIdOrThrow(id);
        if (!"PENDING".equalsIgnoreCase(String.valueOf(app.get("status")))) {
            throw new IllegalArgumentException("该申请已处理，无法重复审批");
        }

        String reviewNote = (note != null && !note.isBlank())
                ? note.trim()
                : "暂未通过审批，如有疑问请联系官方管理员或补充说明后重新提交";

        int changed = jdbcTemplate.update(
                "UPDATE vip_applications SET status = 'REJECTED', reviewer_id = ?, reviewer_name = 'CEO', review_note = ?, reviewed_at = NOW() WHERE id = ? AND status = 'PENDING'",
                ceo.getId(), reviewNote, id
        );
        if (changed != 1) throw new IllegalStateException("申请状态已变化");

        return reviewNote;
    }

    private Map<String, Object> findApplicationByIdOrThrow(Long id) {
        List<Map<String, Object>> found = jdbcTemplate.queryForList(
                "SELECT id, user_id AS userId, target_level AS targetLevel, requested_days AS requestedDays, status FROM vip_applications WHERE id = ? LIMIT 1 FOR UPDATE",
                id
        );
        if (found.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "未找到对应的会员申请记录");
        }
        return found.get(0);
    }

}
