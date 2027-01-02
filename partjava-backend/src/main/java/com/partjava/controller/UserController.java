package com.partjava.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.partjava.common.api.ApiResponse;
import com.partjava.common.util.VipAccessUtils;
import com.partjava.dto.response.LearningStatsResp;
import com.partjava.entity.User;
import com.partjava.repository.UserMapper;
import lombok.Data;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.sql.Date;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/user")
public class UserController {

    private final UserMapper userMapper;
    private final JdbcTemplate jdbcTemplate;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper objectMapper;

    @Autowired
    public UserController(UserMapper userMapper, JdbcTemplate jdbcTemplate, PasswordEncoder passwordEncoder, ObjectMapper objectMapper) {
        this.userMapper = userMapper;
        this.jdbcTemplate = jdbcTemplate;
        this.passwordEncoder = passwordEncoder;
        this.objectMapper = objectMapper;
    }

    // 辅助方法：获取当前登录用户
    private User getCurrentUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userMapper.selectOne(
                new LambdaQueryWrapper<User>().eq(User::getUsername, username)
        );
        if (user == null) {
            throw new IllegalArgumentException("当前登录状态已失效，请重新登录");
        }
        return user;
    }

    /** 浮光屿只需要最近记录的标题和跳转标识，不返回正文、封面或其他人的阅读记录。 */
    @GetMapping("/world-summary")
    public ApiResponse<Map<String, Object>> worldSummary() {
        Long uid = getCurrentUser().getId();
        Map<String, Object> summary = new HashMap<>();
        summary.put("userId", uid);
        jdbcTemplate.queryForList("""
                SELECT id, title FROM notes WHERE author_id = ?
                ORDER BY COALESCE(updated_at, created_at) DESC, id DESC LIMIT 1
                """, uid).stream().findFirst().ifPresent(note -> summary.put("latestNote", note));
        jdbcTemplate.queryForList("""
                SELECT id, title FROM pdf_books WHERE user_id = ?
                AND (last_read_at IS NOT NULL OR reading_seconds > 0)
                ORDER BY COALESCE(last_read_at, updated_at) DESC, id DESC LIMIT 1
                """, uid).stream().findFirst().ifPresent(book -> summary.put("lastBook", book));
        summary.put("challengePassed", jdbcTemplate.queryForObject("""
                SELECT COUNT(DISTINCT s.challenge_id) FROM challenge_submissions s
                JOIN star_challenges c ON c.id = s.challenge_id
                WHERE s.user_id = ? AND s.status = 'ACCEPTED' AND c.status = 'published'
                """, Long.class, uid));
        return ApiResponse.success(summary);
    }

    // 1. 获取学员的 365 天学习打卡与笔记日历热力图数据
    @GetMapping("/learning-stats")
    public ApiResponse<LearningStatsResp> getLearningStats() {
        User user = getCurrentUser();
        Long userId = user.getId();
        Map<String, Integer> countMap = new HashMap<>();
        Map<String, Integer> durationMap = new HashMap<>();

        // 统计近 365 天该学员创建的笔记计数并按天分组
        String notesSql = "SELECT DATE(created_at) as date, COUNT(*) as count FROM notes " +
                "WHERE author_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 365 DAY) " +
                "GROUP BY DATE(created_at)";
        
        jdbcTemplate.query(notesSql, rs -> {
            Date dateVal = rs.getDate("date");
            if (dateVal != null) {
                countMap.put(dateVal.toString(), rs.getInt("count"));
            }
        }, userId);

        // 统计近 365 天该学员的打卡计时学习片段与每日累计学习秒数并按天分组
        String sessionsSql = "SELECT DATE(created_at) as date, COUNT(*) as count, " +
                "COALESCE(SUM(CASE WHEN study_time > 86400 THEN 3600 ELSE study_time END), 0) as total_seconds " +
                "FROM study_sessions " +
                "WHERE user_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 365 DAY) " +
                "GROUP BY DATE(created_at)";

        jdbcTemplate.query(sessionsSql, rs -> {
            Date dateVal = rs.getDate("date");
            if (dateVal != null) {
                String dateStr = dateVal.toString();
                int currentCount = countMap.getOrDefault(dateStr, 0);
                countMap.put(dateStr, currentCount + rs.getInt("count"));

                int currentSeconds = durationMap.getOrDefault(dateStr, 0);
                durationMap.put(dateStr, currentSeconds + rs.getInt("total_seconds"));
            }
        }, userId);

        // 将合并后的每日打卡活动总数映射为前台日历所需要的 0 ~ 4 着色等级
        List<LearningStatsResp.HeatmapData> heatmapDataList = new ArrayList<>();
        countMap.forEach((dateStr, count) -> {
            int level = 0;
            if (count >= 10) {
                level = 4;
            } else if (count >= 6) {
                level = 3;
            } else if (count >= 3) {
                level = 2;
            } else if (count >= 1) {
                level = 1;
            }
            int durationSeconds = durationMap.getOrDefault(dateStr, 0);
            heatmapDataList.add(new LearningStatsResp.HeatmapData(dateStr, count, level, durationSeconds));
        });

        LearningStatsResp resp = LearningStatsResp.builder()
                .heatmapData(heatmapDataList)
                .build();

        return ApiResponse.success(resp);
    }

    // 3. 修改用户密码端点
    @PostMapping("/change-password")
    public ApiResponse<Map<String, Object>> changePassword(@RequestBody ChangePasswordReq req) {
        User user = getCurrentUser();

        // 为兼顾前台 Ant Design Form 传值与标准后端接口，同时提取 oldPassword 和 currentPassword
        String currentPlainPassword = req.getOldPassword() != null ? req.getOldPassword() : req.getCurrentPassword();
        String newPlainPassword = req.getNewPassword();

        if (currentPlainPassword == null || newPlainPassword == null || currentPlainPassword.isEmpty() || newPlainPassword.isEmpty()) {
            return ApiResponse.error("当前密码和新密码不能为空");
        }

        if (newPlainPassword.length() < 6) {
            return ApiResponse.error("新密码长度至少为 6 位");
        }

        // 验证当前密码是否正确
        if (!passwordEncoder.matches(currentPlainPassword, user.getPasswordHash())) {
            return ApiResponse.error("当前密码验证失败，请输入正确密码");
        }

        // 使用 BCrypt 加密新密码并更新落库
        user.setPasswordHash(passwordEncoder.encode(newPlainPassword));
        userMapper.update(null, new com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper<User>()
                    .eq(User::getId, user.getId())
                    .set(User::getPasswordHash, user.getPasswordHash()));

        return ApiResponse.success(Map.of("success", true, "message", "密码修改成功"));
    }

    // 3. 一键打包并导出用户学习数据 JSON
    @GetMapping("/export-data")
    public ResponseEntity<org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody> exportData() {
        User user = getCurrentUser();
        if (VipAccessUtils.getEffectiveVipLevel(user) < 1) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).contentType(MediaType.APPLICATION_JSON)
                    .body(out -> objectMapper.writeValue(out, Map.of("success", false,
                            "message", "全量导出个人学习数据需要开通【体验 VIP】及以上会员")));
        }
        String name = "partjava-data-" + java.time.LocalDate.now(java.time.ZoneId.of("Asia/Shanghai")) + ".json";
        return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=" + name)
                .header(HttpHeaders.CACHE_CONTROL, "private, no-store")
                .header("X-Accel-Buffering", "no")
                .contentType(MediaType.APPLICATION_JSON)
                .body(out -> streamArchive(user, out));
    }

    private void streamArchive(User user, java.io.OutputStream out) throws java.io.IOException {
        Long userId = user.getId();
        Map<String,Object> identity = new LinkedHashMap<>();
        identity.put("id", userId);
        identity.put("name", user.getUsername());
        identity.put("email", user.getEmail());
        identity.put("created_at", user.getCreatedAt() == null ? "" : user.getCreatedAt().toString());
        try (var json = objectMapper.getFactory().createGenerator(out)) {
            json.disable(com.fasterxml.jackson.core.JsonGenerator.Feature.AUTO_CLOSE_JSON_CONTENT);
            json.disable(com.fasterxml.jackson.core.JsonGenerator.Feature.AUTO_CLOSE_TARGET);
            json.writeStartObject();
            json.writeStringField("exportDate", Instant.now().toString());
            json.writeObjectField("user", identity);
            json.writeObjectField("profile", jdbcTemplate.queryForList(
                    "SELECT * FROM user_profiles WHERE user_id=? LIMIT 1", userId).stream().findFirst().orElseGet(HashMap::new));
            long total = 0, published = 0, personal = 0, cursor = 0;
            Long lastNote = jdbcTemplate.queryForObject(
                    "SELECT COALESCE(MAX(id),0) FROM notes WHERE author_id=?", Long.class, userId);
            json.writeArrayFieldStart("notes");
            while (true) {
                var rows = jdbcTemplate.queryForList("""
                        SELECT id,title,content,category,technology,is_public,created_at,updated_at
                        FROM notes WHERE author_id=? AND id>? AND id<=? ORDER BY id LIMIT 32
                        """, userId, cursor, lastNote);
                for (var row : rows) {
                    cursor = ((Number) row.get("id")).longValue();
                    total++;
                    Object flag = row.get("is_public");
                    if (Boolean.TRUE.equals(flag) || flag instanceof Number n && n.intValue() == 1) published++;
                    if (Boolean.FALSE.equals(flag) || flag instanceof Number n && n.intValue() == 0) personal++;
                    json.writeObject(row);
                }
                json.flush();
                if (rows.size() < 32) break;
            }
            json.writeEndArray();
            exportRows(json, "learningStats", "SELECT * FROM learning_stats WHERE user_id=? ORDER BY id", userId, false);
            long sessionCount = exportRows(json, "studySessions",
                    "SELECT * FROM study_sessions WHERE user_id=? ORDER BY created_at DESC,id DESC", userId, false);
            long completed = exportRows(json, "challengeRecords",
                    "SELECT challenge_id,code_passed,thinking_score,completed_at FROM star_challenge_records WHERE user_id=? ORDER BY completed_at DESC,challenge_id,id", userId, true);
            long awards = exportRows(json, "achievements",
                    "SELECT achievement_id,title,description,earned_at FROM user_achievements WHERE user_id=? ORDER BY earned_at DESC,achievement_id", userId, true);
            json.writeObjectField("summary", Map.of("totalNotes", total, "publicNotes", published,
                    "privateNotes", personal, "totalStudySessions", sessionCount,
                    "completedChallenges", completed, "unlockedAchievements", awards));
            json.writeEndObject();
        }
    }

    private long exportRows(com.fasterxml.jackson.core.JsonGenerator json, String field, String sql,
                            Long userId, boolean optional) throws java.io.IOException {
        json.writeArrayFieldStart(field);
        long count;
        try {
            // MySQL Connector/J 前向流式读取，单次 SELECT 固定本表快照，不做深分页。
            Long written = jdbcTemplate.query(connection -> {
                var ps = connection.prepareStatement(sql, java.sql.ResultSet.TYPE_FORWARD_ONLY,
                        java.sql.ResultSet.CONCUR_READ_ONLY);
                ps.setFetchSize(Integer.MIN_VALUE);
                ps.setLong(1, userId);
                return ps;
            }, (org.springframework.jdbc.core.ResultSetExtractor<Long>) rs -> {
                var mapper = new org.springframework.jdbc.core.ColumnMapRowMapper();
                long matched = 0;
                int index = 0;
                while (rs.next()) {
                    var row = mapper.mapRow(rs, index++);
                    try {
                        json.writeObject(row);
                        if (index % 200 == 0) json.flush();
                    } catch (java.io.IOException disconnected) {
                        throw new java.io.UncheckedIOException(disconnected);
                    }
                    Object passed = row.get("code_passed");
                    if (!field.equals("challengeRecords") || Boolean.TRUE.equals(passed)
                            || passed instanceof Number n && n.intValue() == 1) matched++;
                }
                return matched;
            });
            count = java.util.Objects.requireNonNull(written);
        } catch (java.io.UncheckedIOException ex) {
            throw ex.getCause();
        } catch (org.springframework.jdbc.BadSqlGrammarException ex) {
            if (!optional) throw ex;
            log.warn("导出时缺少可选字段或数据表 {}", field);
            count = 0;
        }
        json.writeEndArray();
        return count;
    }

    // 4. VIP 激活接口（已升级为官方申请审批制，禁止自助直通激活）
    @PostMapping("/activate-vip")
    public ResponseEntity<ApiResponse<Map<String, Object>>> activateVip(@RequestBody(required = false) ActivateVipReq req) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(ApiResponse.error("会员已升级为官方申请制，请提交会员申请等待 CEO 审批"));
    }

    // 5. 获取永久共创 VIP（vip_level = 3，不含 CEO 及无 VIP 的特任管理员）荣誉墙名单
    @GetMapping("/vip-founders")
    public ApiResponse<List<Map<String, Object>>> listVipFounders() {
        List<User> founders = userMapper.selectList(
                new LambdaQueryWrapper<User>()
                        .ne(User::getRole, "OWNER")
                        .eq(User::getVip, 1)
                        .eq(User::getVipLevel, 3)
                        .and(q -> q.isNull(User::getVipExpireTime).or().gt(User::getVipExpireTime, java.time.LocalDateTime.now()))
                        .orderByDesc(User::getUpdatedAt)
                        .last("LIMIT 24")
        );
        List<Map<String, Object>> result = new ArrayList<>();
        for (User u : founders) {
            String rawName = (u.getNickname() != null && !u.getNickname().isBlank()) ? u.getNickname() : u.getUsername();
            String username = u.getUsername() != null ? u.getUsername() : "member";
            Map<String, Object> item = new HashMap<>();
            item.put("id", u.getId());
            item.put("displayName", rawName != null ? rawName : username);
            item.put("username", username);
            item.put("isOfficialAdmin", "ADMIN".equalsIgnoreCase(u.getRole()));
            result.add(item);
        }
        return ApiResponse.success(result);
    }

    @Data
    public static class ActivateVipReq {
        private Integer level; // 1=体验VIP, 2=进阶VIP, 3=永久共创
    }

    @Data
    public static class ChangePasswordReq {
        private String oldPassword;
        private String currentPassword;
        private String newPassword;
    }
}
