package com.partjava.common.util;

import com.partjava.entity.User;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;

/**
 * 会员等级与真实权限校验工具：
 * 0 = 免费学员
 * 1 = 体验 VIP（个人 PDF 5 本、AI 深度 Agent 与联网检索、学习数据导出、VIP 闯关）
 * 2 = 进阶 VIP（个人 PDF 50 本、笔记一键复用、星图投稿出题、AI 产物一键落库）
 * 3 = 永久共创 VIP（个人 PDF 无限本、自建双页翻书课程、共创荣誉墙刻名）
 */
public final class VipAccessUtils {

    private VipAccessUtils() {
    }

    public static boolean isAdminOrOwner(User user) {
        if (user == null || user.getRole() == null) {
            return false;
        }
        String role = user.getRole().trim();
        return "ADMIN".equalsIgnoreCase(role) || "OWNER".equalsIgnoreCase(role);
    }

    public static int getEffectiveVipLevel(User user) {
        if (user == null) {
            return 0;
        }
        if (isAdminOrOwner(user)) {
            return 99;
        }
        return getPersonalVipLevel(user);
    }

    public static int getPersonalVipLevel(User user) {
        if (user == null || "OWNER".equalsIgnoreCase(user.getRole())) return 0;
        boolean isVip = user.getVip() != null && user.getVip() == 1;
        if (!isVip) {
            return 0;
        }
        LocalDateTime expireTime = user.getVipExpireTime();
        if (expireTime != null && !expireTime.isAfter(LocalDateTime.now())) {
            return 0;
        }
        return user.getVipLevel() != null ? user.getVipLevel() : 0;
    }

    public static int getPdfUploadLimit(int effectiveLevel) {
        if (effectiveLevel >= 3) {
            return Integer.MAX_VALUE;
        }
        if (effectiveLevel == 2) {
            return 50;
        }
        if (effectiveLevel == 1) {
            return 5;
        }
        return 0;
    }

    public static String getTierName(int requiredLevel) {
        if (requiredLevel >= 3) {
            return "永久共创 VIP";
        }
        if (requiredLevel == 2) {
            return "进阶 VIP";
        }
        if (requiredLevel == 1) {
            return "体验 VIP";
        }
        return "免费学员";
    }

    public static void requireVipLevel(User user, int requiredLevel, String featureLabel) {
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "请先登录后再使用【" + featureLabel + "】");
        }
        int effective = getEffectiveVipLevel(user);
        if (effective < requiredLevel) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "【" + featureLabel + "】需要开通【" + getTierName(requiredLevel) + "】及以上会员，请先升级会员"
            );
        }
    }
}
