package com.partjava.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@ConditionalOnProperty(name = "spring.datasource.hikari.read-only", havingValue = "false", matchIfMissing = true)
public class StudyReceiptCleanup {
    // 客户端与服务端最多接受 7 天补报。多保留一周，避免影响跨日重试。
    static final String DELETE_BATCH = """
            DELETE FROM study_sync_receipts
            WHERE created_at < CURRENT_TIMESTAMP - INTERVAL 14 DAY
            ORDER BY created_at LIMIT 1000
            """;
    private final JdbcTemplate jdbc;

    public StudyReceiptCleanup(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // 每日低峰分批执行。单独提交每批，避免长事务和无限循环。
    @Scheduled(cron = "0 15 3 * * *", zone = "Asia/Shanghai")
    public void clean() {
        int total = 0;
        for (int batch = 0; batch < 100; batch++) {
            int rows = jdbc.update(DELETE_BATCH);
            total += rows;
            if (rows < 1000) {
                if (total > 0) log.info("清理过期学习同步回执 {} 条", total);
                return;
            }
        }
        log.warn("学习同步回执清理达到单次上限 {} 条，剩余记录留待下次处理", total);
    }
}
