package com.partjava.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.partjava.entity.LearningStat;
import com.partjava.entity.StudyProgress;
import java.time.LocalDate;
import java.time.ZoneId;
import com.partjava.event.UserActionEvent;
import com.partjava.repository.LearningStatMapper;
import com.partjava.repository.StudyProgressMapper;
import com.partjava.repository.StudySessionMapper;
import com.partjava.service.StudyService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Slf4j
@Service
public class StudyServiceImpl implements StudyService {

    private final StudySessionMapper studySessionMapper;
    private final LearningStatMapper learningStatMapper;
    private final StudyProgressMapper studyProgressMapper;
    private final ApplicationEventPublisher eventPublisher;
    private final JdbcTemplate jdbcTemplate;

    @Autowired
    public StudyServiceImpl(StudySessionMapper studySessionMapper,
                            LearningStatMapper learningStatMapper,
                            StudyProgressMapper studyProgressMapper,
                            ApplicationEventPublisher eventPublisher,
                            JdbcTemplate jdbcTemplate) {
        this.studySessionMapper = studySessionMapper;
        this.learningStatMapper = learningStatMapper;
        this.studyProgressMapper = studyProgressMapper;
        this.eventPublisher = eventPublisher;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    @Transactional
    public void syncStudyTime(Integer userId, Integer studyTime, String category, String technology,
                              String activity, String requestId, LocalDate day, int[] seconds) {
        if (studyTime == null || studyTime <= 0) return;
        LocalDateTime now = LocalDateTime.now(ZoneId.of("Asia/Shanghai"));
        LocalDate today = now.toLocalDate();
        LocalDate date = day == null ? today : day;
        if (date.isAfter(today) || date.isBefore(today.minusDays(7)) || studyTime > 86400)
            throw new IllegalArgumentException("学习时段超出允许范围");
        // 按账号串行处理首次写入，兼容尚未建立每日唯一索引的旧库。
        jdbcTemplate.queryForObject("SELECT id FROM users WHERE id = ? FOR UPDATE", Long.class, userId);
        if (requestId != null) {
            if (!requestId.matches("[a-f0-9]{32}")) throw new IllegalArgumentException("学习记录标识无效");
            if (jdbcTemplate.update("INSERT IGNORE INTO study_sync_receipts(user_id, request_id) VALUES (?, ?)",
                    userId, requestId) == 0) return;
        }
        // 同一账号按上海业务日合并不同设备的活跃秒。旧客户端无秒位图，仍按原协议累计。
        if (seconds != null) {
            if (seconds.length != studyTime) throw new IllegalArgumentException("学习秒数不一致");
            var masks = jdbcTemplate.queryForList(
                    "SELECT UNCOMPRESS(active_seconds) FROM study_day_activity WHERE user_id=? AND study_day=? FOR UPDATE",
                    byte[].class, userId, date);
            var mask = masks.isEmpty() ? new java.util.BitSet() : java.util.BitSet.valueOf(masks.get(0));
            int before = mask.cardinality();
            for (int second : seconds) {
                if (second < 0 || second >= 86400) throw new IllegalArgumentException("学习时间无效");
                mask.set(second);
            }
            studyTime = mask.cardinality() - before;
            if (studyTime == 0) return;
            jdbcTemplate.update("""
                    INSERT INTO study_day_activity(user_id,study_day,active_seconds) VALUES (?,?,COMPRESS(?))
                    ON DUPLICATE KEY UPDATE active_seconds=COMPRESS(?)
                    """, userId, date, mask.toByteArray(), mask.toByteArray());
        }
        Long credited = jdbcTemplate.queryForObject("""
                SELECT COALESCE(SUM(study_time),0) FROM study_sessions
                WHERE user_id=? AND created_at>=? AND created_at<?
                """, Long.class, userId, date.atStartOfDay(), date.plusDays(1).atStartOfDay());
        studyTime = (int) Math.min(studyTime, Math.max(0L, 86400L - credited));
        if (studyTime == 0) return;
        int changed = jdbcTemplate.update("""
                UPDATE study_sessions SET study_time = COALESCE(study_time,0) + ?,
                    category = ?, technology = ?, activity = ?
                WHERE user_id = ? AND created_at >= ? AND created_at < ? ORDER BY id LIMIT 1
                """, studyTime, category, technology, activity, userId, date.atStartOfDay(), date.plusDays(1).atStartOfDay());
        if (changed == 0) {
            jdbcTemplate.update("""
                    INSERT INTO study_sessions(user_id,study_time,category,technology,activity,created_at)
                    VALUES (?,?,?,?,?,?)
                    """, userId, studyTime, category, technology, activity, date.equals(today) ? now : date.atStartOfDay());
        }
        // 按累计秒数跨过的整分钟计分，避免短片段丢分。MySQL SET 从左到右求值。
        int updated = jdbcTemplate.update("""
                UPDATE learning_stats SET points = COALESCE(points,0) + (MOD(COALESCE(study_time,0),60) + ?) DIV 60,
                  study_time = COALESCE(study_time,0) + ?, category = ?, technology = ?, updated_at = NOW()
                WHERE user_id = ? ORDER BY id LIMIT 1
                """, studyTime, studyTime, category, technology, userId);
        if (updated == 0) {
            jdbcTemplate.update("""
                    INSERT INTO learning_stats (user_id, study_time, points, category, technology, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, NOW(), NOW())
                    """, userId, studyTime, studyTime / 60, category, technology);
        }
        eventPublisher.publishEvent(new UserActionEvent(this, userId, "STUDY_TIME", studyTime));
    }

    @Override
    public Map<String, Object> getUserStudyStats(Integer userId) {
        Map<String, Object> row = jdbcTemplate.queryForMap(
                "SELECT COALESCE(SUM(study_time),0) / 60 AS totalStudyTime, COALESCE(SUM(points),0) AS totalPoints FROM learning_stats WHERE user_id = ?",
                userId);
        return row;
    }

    @Override
    @Transactional
    public void updatePageProgress(Integer userId, String pagePath, boolean completed) {
        if (pagePath == null || pagePath.trim().isEmpty())
            throw new IllegalArgumentException("阅读页面路径不能为空");

        String cleanPath = pagePath.trim();
        StudyProgress progress = studyProgressMapper.selectOne(
                new LambdaQueryWrapper<StudyProgress>()
                        .eq(StudyProgress::getUserId, userId)
                        .eq(StudyProgress::getPagePath, cleanPath));

        int compVal = completed ? 1 : 0;
        if (progress != null) {
            if (progress.getCompleted() == 0 && compVal == 1) {
                progress.setCompleted(compVal);
                progress.setCompletedAt(LocalDateTime.now());
                studyProgressMapper.updateById(progress);
                eventPublisher.publishEvent(new UserActionEvent(this, userId, "READ_PAGE", 1));
            }
        } else {
            progress = StudyProgress.builder()
                    .userId(userId).pagePath(cleanPath).completed(compVal)
                    .completedAt(compVal == 1 ? LocalDateTime.now() : null)
                    .createdAt(LocalDateTime.now()).build();
            studyProgressMapper.insert(progress);
            if (compVal == 1)
                eventPublisher.publishEvent(new UserActionEvent(this, userId, "READ_PAGE", 1));
        }
    }

    @Override
    public List<StudyProgress> getPageProgressList(Integer userId) {
        return studyProgressMapper.selectList(
                new LambdaQueryWrapper<StudyProgress>().eq(StudyProgress::getUserId, userId));
    }

    private static final Set<String> VALID_MASTERY_STATUSES = Set.of("locked", "learning", "mastered");

    @Override
    public Map<String, String> getKnowledgeMastery(Integer userId) {
        if (userId == null) {
            return Map.of();
        }
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT node_id, status FROM user_knowledge_mastery WHERE user_id = ?",
                userId
        );
        Map<String, String> result = new LinkedHashMap<>();
        if (rows != null) {
            for (Map<String, Object> row : rows) {
                Object rawNode = row.get("node_id");
                Object rawStatus = row.get("status");
                if (rawNode != null && rawStatus != null) {
                    String st = String.valueOf(rawStatus);
                    if (VALID_MASTERY_STATUSES.contains(st)) {
                        result.put(String.valueOf(rawNode), st);
                    }
                }
            }
        }
        return result;
    }

    @Override
    public void upsertKnowledgeMastery(Integer userId, String nodeId, String status) {
        if (userId == null) {
            throw new IllegalArgumentException("用户未登录");
        }
        String cleanNodeId = nodeId == null ? "" : nodeId.trim();
        if (cleanNodeId.isEmpty() || cleanNodeId.length() > 120) {
            throw new IllegalArgumentException("知识节点 ID 无效或超过长度限制");
        }
        String cleanStatus = status == null ? "" : status.trim();
        if (!VALID_MASTERY_STATUSES.contains(cleanStatus)) {
            throw new IllegalArgumentException("掌握度状态无效，仅支持 locked / learning / mastered");
        }
        jdbcTemplate.update(
                "INSERT INTO user_knowledge_mastery (user_id, node_id, status) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE status = VALUES(status)",
                userId, cleanNodeId, cleanStatus
        );
    }
}
