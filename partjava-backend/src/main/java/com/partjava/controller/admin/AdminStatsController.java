package com.partjava.controller.admin;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.partjava.common.api.ApiResponse;
import com.partjava.entity.Challenge;
import com.partjava.entity.Note;
import com.partjava.entity.User;
import com.partjava.repository.ChallengeMapper;
import com.partjava.repository.NoteMapper;
import com.partjava.repository.UserMapper;
import org.springframework.web.bind.annotation.*;

import java.lang.management.ManagementFactory;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminStatsController {

    @org.springframework.beans.factory.annotation.Autowired
    private com.partjava.config.StudyActivityMetrics activityMetrics;

    private static final int MAX_AUDIT_LOGS = 100;
    private static final java.util.Deque<Map<String, String>> AUDIT_LOGS = new java.util.concurrent.ConcurrentLinkedDeque<>();

    private static final Map<Integer, String> STAGE_NAMES = Map.ofEntries(
            Map.entry(1, "计算机与编程基础"),
            Map.entry(2, "Python 编程"),
            Map.entry(3, "数学基础"),
            Map.entry(4, "机器学习"),
            Map.entry(5, "深度学习"),
            Map.entry(6, "计算机视觉"),
            Map.entry(7, "自然语言处理"),
            Map.entry(8, "大语言模型"),
            Map.entry(9, "强化学习"),
            Map.entry(10, "工程部署"),
            Map.entry(11, "综合实战")
    );

    private final UserMapper userMapper;
    private final NoteMapper noteMapper;
    private final ChallengeMapper challengeMapper;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    public AdminStatsController(UserMapper userMapper, NoteMapper noteMapper, ChallengeMapper challengeMapper) {
        this.userMapper = userMapper;
        this.noteMapper = noteMapper;
        this.challengeMapper = challengeMapper;
    }

    public void recordAuditLog(String type, String msg) {
        String safeType = (type != null && !type.isBlank()) ? type.trim().toUpperCase() : "INFO";
        if (safeType.length() > 16) safeType = safeType.substring(0, 16);
        String safeMsg = msg != null ? msg.trim() : "";
        if (safeMsg.length() > 500) safeMsg = safeMsg.substring(0, 500);

        Map<String, String> entry = new LinkedHashMap<>();
        entry.put("time", java.time.LocalTime.now().format(java.time.format.DateTimeFormatter.ofPattern("HH:mm:ss")));
        entry.put("type", safeType);
        entry.put("msg", safeMsg);
        AUDIT_LOGS.addFirst(entry);
        while (AUDIT_LOGS.size() > MAX_AUDIT_LOGS) {
            AUDIT_LOGS.pollLast();
        }

        if (jdbcTemplate != null && !safeMsg.isEmpty()) {
            try {
                String operator = "";
                var auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
                if (auth != null && auth.getName() != null && !"anonymousUser".equals(auth.getName())) {
                    operator = auth.getName();
                }
                if (operator.length() > 64) operator = operator.substring(0, 64);
                jdbcTemplate.update(
                        "INSERT INTO admin_audit_logs (log_type, message, operator) VALUES (?, ?, ?)",
                        safeType, safeMsg, operator
                );
            } catch (Exception ignored) {
            }
        }
    }

    private void addAuditLog(String type, String msg) {
        recordAuditLog(type, msg);
    }

    private long safeLongQuery(String sql, Object... args) {
        if (jdbcTemplate == null) return 0L;
        try {
            Long val = jdbcTemplate.queryForObject(sql, Long.class, args);
            return val != null ? val : 0L;
        } catch (Exception ignored) {
            return 0L;
        }
    }

    /** 仪表盘统计数据 */
    @GetMapping("/stats")
    public ApiResponse<Map<String, Object>> getAdminStats() {
        Map<String, Object> data = new LinkedHashMap<>();

        long userCount = userMapper.selectCount(null);
        long noteCount = noteMapper.selectCount(null);
        long challengeCount = challengeMapper.selectCount(new LambdaQueryWrapper<Challenge>().eq(Challenge::getStatus, "published"));
        long adminCount = userMapper.selectCount(new LambdaQueryWrapper<User>().eq(User::getRole, "ADMIN"));
        long bannedCount = userMapper.selectCount(new LambdaQueryWrapper<User>().eq(User::getStatus, "BANNED"));
        long publicNoteCount = noteMapper.selectCount(new LambdaQueryWrapper<Note>().eq(Note::getIsPublic, true));

        data.put("users", userCount);
        if (activityMetrics != null) data.put("studyActivity", activityMetrics.snapshot());
        data.put("notes", noteCount);
        data.put("challenges", challengeCount);
        data.put("admins", adminCount);
        data.put("banned", bannedCount);
        data.put("publicNotes", publicNoteCount);

        // 扩展多模块实时经营指标
        data.put("vipTotal", safeLongQuery("SELECT COUNT(*) FROM users WHERE vip = 1 AND (vip_expire_time IS NULL OR vip_expire_time > NOW())"));
        data.put("vip1Count", safeLongQuery("SELECT COUNT(*) FROM users WHERE vip = 1 AND vip_level = 1 AND (vip_expire_time IS NULL OR vip_expire_time > NOW())"));
        data.put("vip2Count", safeLongQuery("SELECT COUNT(*) FROM users WHERE vip = 1 AND vip_level = 2 AND (vip_expire_time IS NULL OR vip_expire_time > NOW())"));
        data.put("vip3Count", safeLongQuery("SELECT COUNT(*) FROM users WHERE vip = 1 AND vip_level = 3"));
        data.put("vipExpiringSoon", safeLongQuery("SELECT COUNT(*) FROM users WHERE vip = 1 AND vip_level IN (1, 2) AND vip_expire_time > NOW() AND vip_expire_time <= DATE_ADD(NOW(), INTERVAL 7 DAY)"));
        data.put("pdfBooks", safeLongQuery("SELECT COUNT(*) FROM pdf_books"));
        data.put("pdfUserBooks", safeLongQuery("SELECT COUNT(*) FROM pdf_books WHERE is_demo = 0"));
        data.put("pdfTotalBytes", safeLongQuery("SELECT COALESCE(SUM(file_size), 0) FROM pdf_books"));
        data.put("customCourses", safeLongQuery("SELECT COUNT(*) FROM custom_courses"));
        data.put("customCategories", safeLongQuery("SELECT COUNT(*) FROM custom_course_categories"));
        data.put("comments", safeLongQuery("SELECT COUNT(*) FROM comments"));
        data.put("aiConversations", safeLongQuery("SELECT COUNT(*) FROM ai_conversations"));
        data.put("aiMessages", safeLongQuery("SELECT COUNT(*) FROM ai_messages"));

        // 近7天真实活跃与提交趋势
        Map<String, Long> activeUsersByDate = new HashMap<>();
        Map<String, Long> submissionsByDate = new HashMap<>();
        List<Map<String, Object>> stageDistribution = new ArrayList<>();

        if (jdbcTemplate != null) {
            try {
                List<Map<String, Object>> activeRows = jdbcTemplate.queryForList(
                        "SELECT d, COUNT(DISTINCT uid) AS cnt FROM (" +
                                "SELECT study_date AS d, user_id AS uid FROM study_sessions WHERE study_date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) " +
                                "UNION ALL " +
                                "SELECT DATE(submitted_at) AS d, user_id AS uid FROM challenge_submissions WHERE submitted_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) " +
                                "UNION ALL " +
                                "SELECT DATE(created_at) AS d, author_id AS uid FROM notes WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)" +
                                ") t GROUP BY d"
                );
                for (Map<String, Object> row : activeRows) {
                    if (row.get("d") != null && row.get("cnt") != null) {
                        activeUsersByDate.put(String.valueOf(row.get("d")), ((Number) row.get("cnt")).longValue());
                    }
                }
            } catch (Exception ignored) {
            }

            try {
                List<Map<String, Object>> subRows = jdbcTemplate.queryForList(
                        "SELECT DATE(submitted_at) AS d, COUNT(*) AS cnt FROM challenge_submissions " +
                                "WHERE submitted_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) GROUP BY DATE(submitted_at)"
                );
                for (Map<String, Object> row : subRows) {
                    if (row.get("d") != null && row.get("cnt") != null) {
                        submissionsByDate.put(String.valueOf(row.get("d")), ((Number) row.get("cnt")).longValue());
                    }
                }
            } catch (Exception ignored) {
            }

            try {
                List<Map<String, Object>> stageRows = jdbcTemplate.queryForList(
                        "SELECT stage_id, COUNT(*) AS cnt FROM star_challenges WHERE status = 'published' GROUP BY stage_id ORDER BY stage_id"
                );
                for (Map<String, Object> row : stageRows) {
                    if (row.get("stage_id") != null && row.get("cnt") != null) {
                        int stageId = ((Number) row.get("stage_id")).intValue();
                        long cnt = ((Number) row.get("cnt")).longValue();
                        Map<String, Object> item = new LinkedHashMap<>();
                        item.put("stageId", stageId);
                        item.put("name", STAGE_NAMES.getOrDefault(stageId, "阶段 " + stageId));
                        item.put("value", cnt);
                        stageDistribution.add(item);
                    }
                }
            } catch (Exception ignored) {
            }
        }

        List<Map<String, Object>> trend = new ArrayList<>();
        java.time.LocalDate today = java.time.LocalDate.now();
        java.time.format.DateTimeFormatter fmt = java.time.format.DateTimeFormatter.ofPattern("MM-dd");
        for (int i = 6; i >= 0; i--) {
            java.time.LocalDate d = today.minusDays(i);
            String dateKey = d.toString();
            Map<String, Object> point = new LinkedHashMap<>();
            point.put("date", dateKey);
            point.put("day", i == 0 ? "今日" : d.format(fmt));
            point.put("activeUsers", activeUsersByDate.getOrDefault(dateKey, 0L));
            point.put("submissions", submissionsByDate.getOrDefault(dateKey, 0L));
            trend.add(point);
        }
        data.put("weeklyTrend", trend);
        data.put("stageDistribution", stageDistribution);

        return ApiResponse.success(data);
    }

    /** 管理端获取所有笔记（服务端分页 + 可见性筛选 + 批量填充作者名） */
    @GetMapping("/notes")
    public ApiResponse<Page<Note>> getAdminNotes(
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer limit,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String visibility) {
        int safePage = Math.max(1, page != null ? page : 1);
        int safeLimit = Math.min(100, Math.max(1, limit != null ? limit : 10));
        Page<Note> notePage = new Page<>(safePage, safeLimit);
        LambdaQueryWrapper<Note> query = new LambdaQueryWrapper<Note>()
                .orderByDesc(Note::getUpdatedAt);
        if ("public".equalsIgnoreCase(visibility)) {
            query.eq(Note::getIsPublic, true);
        } else if ("private".equalsIgnoreCase(visibility)) {
            query.eq(Note::getIsPublic, false);
        }
        if (search != null && !search.trim().isEmpty()) {
            String kw = search.trim();
            Long numericId = null;
            if (kw.matches("\\d+")) {
                try {
                    numericId = Long.parseLong(kw);
                } catch (NumberFormatException ignored) {
                }
            }
            final Long exactId = numericId;
            query.and(q -> {
                q.like(Note::getTitle, kw).or().like(Note::getCategory, kw);
                if (exactId != null) {
                    q.or().eq(Note::getId, exactId).or().eq(Note::getAuthorId, exactId);
                }
            });
        }
        noteMapper.selectPage(notePage, query);

        List<Note> records = notePage.getRecords();
        if (records != null && !records.isEmpty()) {
            Set<Long> authorIds = new HashSet<>();
            for (Note n : records) {
                if (n.getAuthorId() != null) authorIds.add(n.getAuthorId());
            }
            if (!authorIds.isEmpty()) {
                Map<Long, String> authorNames = new HashMap<>();
                for (User u : userMapper.selectBatchIds(authorIds)) {
                    if (u != null && u.getId() != null) {
                        authorNames.put(u.getId(), u.getUsername());
                    }
                }
                for (Note n : records) {
                    if (n.getAuthorId() != null && authorNames.containsKey(n.getAuthorId())) {
                        n.setAuthorName(authorNames.get(n.getAuthorId()));
                    }
                }
            }
        }
        return ApiResponse.success(notePage);
    }

    /** 管理端删除笔记 */
    @DeleteMapping("/notes/{id}")
    public ApiResponse<Void> deleteAdminNote(@PathVariable("id") Long noteId) {
        Note note = noteMapper.selectById(noteId);
        if (note == null) throw new IllegalArgumentException("笔记不存在");
        noteMapper.deleteById(noteId);
        addAuditLog("WARN", "删除笔记 #" + noteId + "《" + note.getTitle() + "》");
        return ApiResponse.success(null);
    }

    /** 管理端切换笔记公开/私有状态 */
    @org.springframework.web.bind.annotation.PutMapping("/notes/{id}/visibility")
    public ApiResponse<Note> updateNoteVisibility(
            @PathVariable("id") Long noteId,
            @org.springframework.web.bind.annotation.RequestBody(required = false) Map<String, Object> body) {
        Note note = noteMapper.selectById(noteId);
        if (note == null) throw new IllegalArgumentException("笔记不存在");
        Object isPublicObj = body != null ? body.get("isPublic") : null;
        boolean targetPublic = isPublicObj instanceof Boolean
                ? (Boolean) isPublicObj
                : !Boolean.TRUE.equals(note.getIsPublic());
        note.setIsPublic(targetPublic);
        noteMapper.updateById(note);
        addAuditLog("INFO", "切换笔记 #" + noteId + "《" + note.getTitle() + "》为" + (targetPublic ? "公开" : "私有"));
        return ApiResponse.success(note);
    }

    private String formatBytesReadable(long bytes) {
        if (bytes < 1024L) return bytes + " B";
        if (bytes < 1024L * 1024L) return String.format("%.1f KB", bytes / 1024.0);
        if (bytes < 1024L * 1024L * 1024L) return String.format("%.1f MB", bytes / (1024.0 * 1024.0));
        return String.format("%.1f GB", bytes / (1024.0 * 1024.0 * 1024.0));
    }

    /** 运行时节点与基础设施遥测（真实 JVM + MySQL + 存储/沙箱节点） */
    @GetMapping("/containers")
    public ApiResponse<List<Map<String, String>>> getContainers() {
        List<Map<String, String>> list = new ArrayList<>();
        Runtime rt = Runtime.getRuntime();
        long usedMB = (rt.totalMemory() - rt.freeMemory()) / (1024 * 1024);
        long maxMB = rt.maxMemory() / (1024 * 1024);

        String cpuStr = "—";
        var osBean = ManagementFactory.getOperatingSystemMXBean();
        if (osBean instanceof com.sun.management.OperatingSystemMXBean sunOs) {
            double procCpu = sunOs.getProcessCpuLoad();
            double sysCpu = sunOs.getCpuLoad();
            double val = procCpu >= 0 ? procCpu : sysCpu;
            if (val >= 0) {
                cpuStr = String.format("%.1f%%", val * 100.0);
            }
        }
        long uptimeSec = ManagementFactory.getRuntimeMXBean().getUptime() / 1000;
        String uptimeStr = uptimeSec >= 3600
                ? (uptimeSec / 3600) + "h " + ((uptimeSec % 3600) / 60) + "m"
                : Math.max(1, uptimeSec / 60) + "m";

        Map<String, String> jvm = new LinkedHashMap<>();
        jvm.put("id", "jvm-main");
        jvm.put("name", "PartJava 后端 JVM 引擎");
        jvm.put("status", "RUNNING");
        jvm.put("cpu", cpuStr);
        jvm.put("memory", usedMB + "MB / " + maxMB + "MB");
        jvm.put("uptime", uptimeStr);
        list.add(jvm);

        boolean dbUp = safeLongQuery("SELECT 1") == 1L;
        Map<String, String> dbNode = new LinkedHashMap<>();
        dbNode.put("id", "mysql-db");
        dbNode.put("name", "MySQL 主数据库节点");
        dbNode.put("status", dbUp ? "RUNNING" : "ERROR");
        dbNode.put("cpu", dbUp ? "正常" : "异常");
        dbNode.put("memory", safeLongQuery("SELECT COUNT(*) FROM users") + " 用户 / " + safeLongQuery("SELECT COUNT(*) FROM notes") + " 笔记");
        dbNode.put("uptime", dbUp ? "在线" : "断开");
        list.add(dbNode);

        java.io.File rootDisk = new java.io.File("/");
        long freeDiskGB = rootDisk.getUsableSpace() / (1024L * 1024L * 1024L);
        long pdfBytes = safeLongQuery("SELECT COALESCE(SUM(file_size), 0) FROM pdf_books");
        Map<String, String> storageNode = new LinkedHashMap<>();
        storageNode.put("id", "storage-sandbox");
        storageNode.put("name", "PDF 存储与沙箱网关");
        storageNode.put("status", "RUNNING");
        storageNode.put("cpu", freeDiskGB + "GB 可用");
        storageNode.put("memory", "PDF " + formatBytesReadable(pdfBytes));
        storageNode.put("uptime", safeLongQuery("SELECT COUNT(*) FROM challenge_submissions") + " 次评测");
        list.add(storageNode);

        return ApiResponse.success(list);
    }

    /** 实时刷新运行时节点（针对 JVM 节点可执行一次 GC 并记录审计日志） */
    @PostMapping("/containers/{id}/refresh")
    public ApiResponse<List<Map<String, String>>> refreshContainer(@PathVariable("id") String id) {
        if ("jvm-main".equals(id)) {
            System.gc();
            addAuditLog("INFO", "管理员触发 JVM 内存整理并刷新节点遥测 (jvm-main)");
        } else {
            addAuditLog("INFO", "管理员刷新基础设施节点状态 (" + id + ")");
        }
        return getContainers();
    }

    /** 记录管理员终端/管理操作日志 */
    @org.springframework.web.bind.annotation.PostMapping("/logs")
    public ApiResponse<Map<String, String>> appendSystemLog(
            @org.springframework.web.bind.annotation.RequestBody(required = false) Map<String, Object> body) {
        String type = body != null && body.get("type") != null ? String.valueOf(body.get("type")).trim().toUpperCase() : "INFO";
        String msg = body != null && body.get("msg") != null ? String.valueOf(body.get("msg")).trim() : "";
        if (!msg.isEmpty()) {
            addAuditLog(type, msg);
        }
        Map<String, String> latest = AUDIT_LOGS.peekFirst();
        return ApiResponse.success(latest != null ? latest : Map.of("time", "", "type", type, "msg", msg));
    }

    /** 系统运行日志（优先读取 MySQL 持久化审计日志） */
    @GetMapping("/logs")
    public ApiResponse<List<Map<String, String>>> getSystemLogs() {
        List<Map<String, String>> logs = new ArrayList<>();

        boolean loadedPersisted = false;
        if (jdbcTemplate != null) {
            try {
                List<Map<String, Object>> persisted = jdbcTemplate.queryForList(
                        "SELECT log_type, message, operator, DATE_FORMAT(created_at, '%m-%d %H:%i:%s') AS t " +
                                "FROM admin_audit_logs ORDER BY id DESC LIMIT 30"
                );
                for (Map<String, Object> row : persisted) {
                    Map<String, String> item = new LinkedHashMap<>();
                    String op = row.get("operator") != null ? String.valueOf(row.get("operator")).trim() : "";
                    String messageText = row.get("message") != null ? String.valueOf(row.get("message")) : "";
                    item.put("time", row.get("t") != null ? String.valueOf(row.get("t")) : "--:--:--");
                    item.put("type", row.get("log_type") != null ? String.valueOf(row.get("log_type")) : "INFO");
                    item.put("msg", op.isEmpty() ? messageText : ("[" + op + "] " + messageText));
                    logs.add(item);
                }
                loadedPersisted = !persisted.isEmpty();
            } catch (Exception ignored) {
            }
        }

        if (!loadedPersisted && !AUDIT_LOGS.isEmpty()) {
            logs.addAll(AUDIT_LOGS);
        }

        if (jdbcTemplate != null) {
            try {
                List<Map<String, Object>> recentSubs = jdbcTemplate.queryForList(
                        "SELECT id, challenge_id, user_id, status, DATE_FORMAT(submitted_at, '%m-%d %H:%i:%s') AS t " +
                                "FROM challenge_submissions ORDER BY id DESC LIMIT 5"
                );
                for (Map<String, Object> row : recentSubs) {
                    Map<String, String> item = new LinkedHashMap<>();
                    String st = String.valueOf(row.get("status"));
                    item.put("time", row.get("t") != null ? String.valueOf(row.get("t")) : "--:--:--");
                    item.put("type", ("ACCEPTED".equalsIgnoreCase(st) || "passed".equalsIgnoreCase(st)) ? "SUCCESS" : "INFO");
                    item.put("msg", "判题提交 #" + row.get("id") + " (用户#" + row.get("user_id") + " / 题目#" + row.get("challenge_id") + ") 状态: " + st);
                    logs.add(item);
                }
            } catch (Exception ignored) {
            }

            try {
                List<Map<String, Object>> recentNotes = jdbcTemplate.queryForList(
                        "SELECT id, title, author_id, DATE_FORMAT(created_at, '%m-%d %H:%i:%s') AS t " +
                                "FROM notes ORDER BY id DESC LIMIT 5"
                );
                for (Map<String, Object> row : recentNotes) {
                    Map<String, String> item = new LinkedHashMap<>();
                    item.put("time", row.get("t") != null ? String.valueOf(row.get("t")) : "--:--:--");
                    item.put("type", "INFO");
                    item.put("msg", "新笔记 #" + row.get("id") + "《" + row.get("title") + "》(作者 UID-" + row.get("author_id") + ")");
                    logs.add(item);
                }
            } catch (Exception ignored) {
            }
        }

        if (logs.isEmpty()) {
            Map<String, String> log = new LinkedHashMap<>();
            log.put("time", String.format("%tT", Calendar.getInstance()));
            log.put("type", "SUCCESS");
            log.put("msg", "PartJava 后台管理系统已启动，等待管理员操作...");
            logs.add(log);
        }
        return ApiResponse.success(logs);
    }
}
