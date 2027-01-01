package com.partjava.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.ZonedDateTime;
import java.time.ZoneId;
import java.util.Map;

/** 只读取按日聚合的运行数据，不读取账号和活跃秒位图。 */
@Component
@Slf4j
public class StudyActivityMetrics {
    private final JdbcTemplate reader;
    private volatile Map<String, Object> snapshot = Map.of("state", "pending");

    public StudyActivityMetrics(JdbcTemplate jdbc) {
        reader = new JdbcTemplate(java.util.Objects.requireNonNull(jdbc.getDataSource()));
        reader.setQueryTimeout(8);
    }

    public Map<String, Object> snapshot() {
        return snapshot;
    }

    @Scheduled(initialDelay = 45000, fixedDelay = 21600000)
    public void refresh() {
        var now = ZonedDateTime.now(ZoneId.of("Asia/Shanghai"));
        LocalDate today = now.toLocalDate();
        try {
            Integer present = reader.queryForObject("""
                    SELECT COUNT(*) FROM information_schema.tables
                    WHERE table_schema=DATABASE() AND table_name='study_day_activity'
                    """, Integer.class);
            if (Integer.valueOf(0).equals(present)) {
                snapshot = Map.of("state", "missing");
                return;
            }
            var totals = reader.queryForMap("""
                    SELECT COUNT(*) AS amount, MIN(study_day) AS oldest
                    FROM study_day_activity
                    """);
            var weeks = reader.queryForMap("""
                    SELECT COUNT(CASE WHEN study_day>=? THEN 1 END) AS recent,
                           COUNT(CASE WHEN study_day<? THEN 1 END) AS previous_count
                    FROM study_day_activity WHERE study_day>=? AND study_day<?
                    """, today.minusDays(7), today.minusDays(7), today.minusDays(14), today);
            Long bytes = reader.queryForObject("""
                    SELECT COALESCE(data_length,0)+COALESCE(index_length,0)
                    FROM information_schema.tables
                    WHERE table_schema=DATABASE() AND table_name='study_day_activity'
                    """, Long.class);
            long count = ((Number) totals.get("amount")).longValue();
            long recent = ((Number) weeks.get("recent")).longValue();
            long previous = ((Number) weeks.get("previous_count")).longValue();
            snapshot = Map.of("state", "ready", "count", count, "oldest",
                    String.valueOf(totals.get("oldest") == null ? "—" : totals.get("oldest")),
                    "recent", recent, "previous", previous, "bytes", bytes == null ? 0L : bytes,
                    "sampled", now.toLocalDateTime().withNano(0).toString());
            log.info("学习活跃时段容量 记录={} 估算字节={} 近七日={} 前七日={}", count, bytes, recent, previous);
        } catch (org.springframework.dao.DataAccessException ex) {
            var stale = new java.util.LinkedHashMap<>(snapshot);
            stale.put("state", "unavailable");
            snapshot = Map.copyOf(stale);
            var cause = ex.getMostSpecificCause();
            log.warn("学习活跃时段容量统计暂不可用 {} SQL error {}",
                    ex.getClass().getSimpleName(), cause instanceof java.sql.SQLException sql ? sql.getErrorCode() : 0);
        }
    }
}
