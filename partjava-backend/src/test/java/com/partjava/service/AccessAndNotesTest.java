package com.partjava.service;

import com.partjava.common.util.VipAccessUtils;
import com.partjava.entity.User;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class AccessAndNotesTest {
    @Test
    void membershipAndExperienceAccess() {
        assertEquals(0, VipAccessUtils.getEffectiveVipLevel(null));
        int[] limits = {0, 5, 50, Integer.MAX_VALUE};
        for (int i = 0; i <= 3; i++) {
            var user = User.builder().role("USER").vip(i == 0 ? 0 : 1).vipLevel(i).build();
            assertEquals(i, VipAccessUtils.getEffectiveVipLevel(user));
            assertEquals(limits[i], VipAccessUtils.getPdfUploadLimit(i));
            user.setVipExpireTime(LocalDateTime.now().plusDays(1));
            assertEquals(i, VipAccessUtils.getEffectiveVipLevel(user));
            user.setVipExpireTime(LocalDateTime.now().minusSeconds(1));
            assertEquals(0, VipAccessUtils.getEffectiveVipLevel(user));
            for (String role : new String[]{"ADMIN", "OWNER"}) {
                user.setRole(role);
                assertEquals(99, VipAccessUtils.getEffectiveVipLevel(user));
                VipAccessUtils.requireVipLevel(user, 3, "课程");
            }
        }
    }

    @Test
    void markdownCountAndReadOnlyGuard() {
        assertEquals(0, NoteWordCounts.count(null));
        assertEquals(4, NoteWordCounts.count("# 学习 Java [one](https://example.org)\n```hidden```"));
        var jdbc = org.mockito.Mockito.mock(org.springframework.jdbc.core.JdbcTemplate.class);
        new NoteWordCounts(jdbc, true).fillMissing();
        org.mockito.Mockito.verifyNoInteractions(jdbc);
    }
}
