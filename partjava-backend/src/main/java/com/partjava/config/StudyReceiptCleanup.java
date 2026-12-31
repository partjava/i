package com.partjava.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;
import java.time.Duration;
import java.time.LocalDateTime;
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

    private static final String OLDEST = "SELECT MIN(created_at) FROM study_sync_receipts";
    private volatile boolean backlog;

    @Scheduled(cron = "0 15 3 * * *", zone = "Asia/Shanghai")
    public void daily() {
        runLocked(false);
    }

    // 每半小时探测一次。实例重启丢失积压标记后也能发现超过 15 天的漏清回执。
    @Scheduled(cron = "0 0,30 * * * *", zone = "Asia/Shanghai")
    public void catchUp() {
        runLocked(true);
    }

    private void runLocked(boolean retry) {
        jdbc.execute((ConnectionCallback<Void>) connection -> {
            if (connection.isReadOnly() || !connection.getAutoCommit()) return null;
            // 命名锁绑定物理连接，整个任务复用同一连接，单批独立提交。
            JdbcTemplate session = new JdbcTemplate(new SingleConnectionDataSource(connection, true));
            session.setQueryTimeout(5);
            String lock = "partjava.study.cleanup." + Integer.toHexString(
                    java.util.Objects.hashCode(connection.getCatalog()));
            Integer acquired = session.queryForObject("SELECT GET_LOCK(?, 0)", Integer.class, lock);
            if (!Integer.valueOf(1).equals(acquired)) return null;
            try {
                var now = session.queryForObject("SELECT CURRENT_TIMESTAMP", LocalDateTime.class);
                var oldest = session.queryForObject(OLDEST, LocalDateTime.class);
                if (retry && !backlog && (oldest == null || !oldest.isBefore(now.minusDays(15)))) return null;
                long start = System.nanoTime();
                int receipts = clean(session, start);
                var remaining = session.queryForObject(OLDEST, LocalDateTime.class);
                backlog = remaining != null && remaining.isBefore(now.minusDays(14));
                log.info("学习同步回执清理 数量={} 耗时ms={} 最早回执={} 仍有积压={}",
                        receipts, Duration.ofNanos(System.nanoTime() - start).toMillis(), remaining, backlog);
                if (backlog) log.warn("学习同步回执仍有积压，将在下一轮继续清理");
            } finally {
                session.queryForObject("SELECT RELEASE_LOCK(?)", Integer.class, lock);
            }
            return null;
        });
    }

    static int clean(JdbcTemplate session, long start) {
        int total = 0;
        for (int batch = 0; batch < 100 && System.nanoTime() - start < Duration.ofSeconds(20).toNanos(); batch++) {
            int rows = session.update(DELETE_BATCH);
            total += rows;
            if (rows < 1000) break;
        }
        return total;
    }
}
