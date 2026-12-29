package com.partjava.service;

import jakarta.annotation.PostConstruct;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;
import java.util.regex.Pattern;

@Slf4j
@Service
public class TrafficMonitorService {

    private static final int MAX_QUEUE_SIZE = 4000;
    private static final int MAX_BATCH_SIZE = 500;
    private static final Pattern VALID_IP_PATTERN = Pattern.compile("^[0-9a-fA-F:.]{3,64}$");
    private static final Pattern CLEAN_IP_CHARS = Pattern.compile("[^0-9a-fA-F:.]");
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");
    private static final DateTimeFormatter DT_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private static final List<BotRule> BOT_RULES = List.of(
            new BotRule("bytespider", "Bytespider"),
            new BotRule("gptbot", "GPTBot"),
            new BotRule("chatgpt-user", "ChatGPT-User"),
            new BotRule("ccbot", "CCBot"),
            new BotRule("claudebot", "ClaudeBot"),
            new BotRule("anthropic-ai", "Anthropic-AI"),
            new BotRule("amazonbot", "Amazonbot"),
            new BotRule("perplexitybot", "PerplexityBot"),
            new BotRule("google-extended", "Google-Extended"),
            new BotRule("semrushbot", "SemrushBot"),
            new BotRule("ahrefsbot", "AhrefsBot"),
            new BotRule("mj12bot", "MJ12bot"),
            new BotRule("dotbot", "DotBot"),
            new BotRule("blexbot", "BLEXBot"),
            new BotRule("dataforseobot", "DataForSeoBot"),
            new BotRule("petalbot", "PetalBot"),
            new BotRule("googlebot", "Googlebot"),
            new BotRule("bingbot", "Bingbot"),
            new BotRule("baiduspider", "Baiduspider"),
            new BotRule("sogou", "Sogou"),
            new BotRule("360spider", "360Spider"),
            new BotRule("yisouspider", "YisouSpider"),
            new BotRule("yandexbot", "YandexBot"),
            new BotRule("duckduckbot", "DuckDuckBot"),
            new BotRule("scrapy", "Scrapy"),
            new BotRule("python-requests", "python-requests"),
            new BotRule("httpx", "httpx"),
            new BotRule("aiohttp", "aiohttp"),
            new BotRule("go-http-client", "Go-http-client"),
            new BotRule("curl/", "curl"),
            new BotRule("wget/", "wget"),
            new BotRule("headlesschrome", "HeadlessChrome"),
            new BotRule("phantomjs", "PhantomJS")
    );

    private final JdbcTemplate jdbcTemplate;
    private final ConcurrentLinkedQueue<AccessEvent> pendingQueue = new ConcurrentLinkedQueue<>();
    private final AtomicInteger queueSize = new AtomicInteger(0);
    private final ConcurrentHashMap<String, BlockedIpEntry> blockedCache = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, AtomicLong> pendingHitCounts = new ConcurrentHashMap<>();

    public TrafficMonitorService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostConstruct
    public void init() {
        refreshBlockedCache();
    }

    public record BotInfo(boolean isBot, String botName) {}

    private record BotRule(String needle, String label) {}

    private record BlockedIpEntry(String ip, LocalDateTime expiresAt) {
        boolean isExpired(LocalDateTime now) {
            return expiresAt != null && !expiresAt.isAfter(now);
        }
    }

    private record AccessEvent(
            String source,
            String ip,
            String path,
            String method,
            int statusCode,
            long bytesSent,
            int durationMs,
            boolean isAuthenticated,
            Integer userId,
            String visitorId,
            boolean isBot,
            String botName,
            String deviceType,
            String userAgent,
            String referer,
            LocalDateTime createdAt
    ) {}

    public String extractClientIp(HttpServletRequest req) {
        String ip = null;
        String xff = req.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            int comma = xff.indexOf(',');
            ip = (comma >= 0 ? xff.substring(0, comma) : xff).trim();
        }
        if (ip == null || ip.isBlank()) {
            String xri = req.getHeader("X-Real-IP");
            if (xri != null && !xri.isBlank()) {
                ip = xri.trim();
            }
        }
        if (ip == null || ip.isBlank()) {
            ip = req.getRemoteAddr();
        }
        return normalizeIp(ip);
    }

    public String normalizeIp(String raw) {
        if (raw == null || raw.isBlank()) {
            return "unknown";
        }
        String ip = raw.trim();
        if (ip.startsWith("::ffff:")) {
            ip = ip.substring(7);
        }
        if ("0:0:0:0:0:0:0:1".equals(ip) || "::1".equals(ip)) {
            return "127.0.0.1";
        }
        ip = CLEAN_IP_CHARS.matcher(ip).replaceAll("");
        if (ip.isEmpty()) {
            return "unknown";
        }
        return ip.length() > 64 ? ip.substring(0, 64) : ip;
    }

    public boolean isLoopbackIp(String rawIp) {
        if (rawIp == null || rawIp.isBlank()) {
            return false;
        }
        String ip = rawIp.trim().toLowerCase(Locale.ROOT);
        return "127.0.0.1".equals(ip)
                || "::1".equals(ip)
                || "0:0:0:0:0:0:0:1".equals(ip)
                || "localhost".equals(ip)
                || "::ffff:127.0.0.1".equals(ip);
    }

    public BotInfo classifyBot(String ua) {
        if (ua == null || ua.isBlank()) {
            return new BotInfo(true, "EmptyUA");
        }
        String lower = ua.toLowerCase(Locale.ROOT);
        for (BotRule rule : BOT_RULES) {
            if (lower.contains(rule.needle())) {
                return new BotInfo(true, rule.label());
            }
        }
        if (lower.contains("bot") || lower.contains("spider") || lower.contains("crawler") || lower.contains("scraper")) {
            return new BotInfo(true, "GenericBot");
        }
        return new BotInfo(false, "");
    }

    public String detectDevice(String ua, String clientHint, boolean isBot) {
        if (isBot) {
            return "bot";
        }
        if (clientHint != null && !clientHint.isBlank()) {
            String h = clientHint.trim().toLowerCase(Locale.ROOT);
            if ("mobile".equals(h) || "tablet".equals(h) || "desktop".equals(h)) {
                return h;
            }
        }
        if (ua == null || ua.isBlank()) {
            return "desktop";
        }
        String lower = ua.toLowerCase(Locale.ROOT);
        if (lower.contains("ipad") || lower.contains("tablet")) {
            return "tablet";
        }
        if (lower.contains("mobile") || lower.contains("android") || lower.contains("iphone") || lower.contains("ipod")) {
            return "mobile";
        }
        return "desktop";
    }

    public void recordApiRequest(
            String ip,
            String path,
            String method,
            int statusCode,
            long bytesSent,
            int durationMs,
            Integer userId,
            String userAgent,
            String referer
    ) {
        BotInfo bot = classifyBot(userAgent);
        String device = detectDevice(userAgent, null, bot.isBot());
        enqueue(new AccessEvent(
                "api",
                normalizeIp(ip),
                truncate(path, 255),
                truncate(method == null ? "GET" : method.toUpperCase(Locale.ROOT), 12),
                statusCode,
                Math.max(0L, bytesSent),
                Math.max(0, durationMs),
                userId != null,
                userId,
                "",
                bot.isBot(),
                truncate(bot.botName(), 48),
                device,
                truncate(userAgent, 255),
                truncate(referer, 255),
                LocalDateTime.now()
        ));
    }

    public void recordPageVisit(
            String ip,
            String path,
            Integer userId,
            String visitorId,
            String deviceHint,
            String userAgent,
            String referer
    ) {
        BotInfo bot = classifyBot(userAgent);
        String device = detectDevice(userAgent, deviceHint, bot.isBot());
        enqueue(new AccessEvent(
                "page",
                normalizeIp(ip),
                truncate(path, 255),
                "GET",
                200,
                0L,
                0,
                userId != null,
                userId,
                truncate(visitorId, 64),
                bot.isBot(),
                truncate(bot.botName(), 48),
                device,
                truncate(userAgent, 255),
                truncate(referer, 255),
                LocalDateTime.now()
        ));
    }

    private void enqueue(AccessEvent event) {
        if (queueSize.get() >= MAX_QUEUE_SIZE) {
            return;
        }
        pendingQueue.offer(event);
        queueSize.incrementAndGet();
    }

    @Scheduled(fixedDelay = 5000)
    public void flushQueue() {
        flushEventsBatch();
        flushHitCounts();
    }

    public void flushNow() {
        flushEventsBatch();
        flushHitCounts();
    }

    private synchronized void flushEventsBatch() {
        List<AccessEvent> batch = new ArrayList<>(MAX_BATCH_SIZE);
        while (batch.size() < MAX_BATCH_SIZE) {
            AccessEvent ev = pendingQueue.poll();
            if (ev == null) {
                break;
            }
            queueSize.decrementAndGet();
            batch.add(ev);
        }
        if (batch.isEmpty()) {
            return;
        }
        String sql = "INSERT INTO site_access_logs " +
                "(source, ip, path, method, status_code, bytes_sent, duration_ms, is_authenticated, user_id, visitor_id, is_bot, bot_name, device_type, user_agent, referer, created_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try {
            jdbcTemplate.batchUpdate(sql, batch, batch.size(), (ps, ev) -> {
                ps.setString(1, ev.source());
                ps.setString(2, ev.ip());
                ps.setString(3, ev.path());
                ps.setString(4, ev.method());
                ps.setInt(5, ev.statusCode());
                ps.setLong(6, ev.bytesSent());
                ps.setInt(7, ev.durationMs());
                ps.setInt(8, ev.isAuthenticated() ? 1 : 0);
                if (ev.userId() != null) {
                    ps.setInt(9, ev.userId());
                } else {
                    ps.setNull(9, java.sql.Types.INTEGER);
                }
                ps.setString(10, ev.visitorId());
                ps.setInt(11, ev.isBot() ? 1 : 0);
                ps.setString(12, ev.botName());
                ps.setString(13, ev.deviceType());
                ps.setString(14, ev.userAgent());
                ps.setString(15, ev.referer());
                ps.setTimestamp(16, Timestamp.valueOf(ev.createdAt()));
            });
        } catch (Exception e) {
            log.warn("批量写入 site_access_logs 失败（丢弃 {} 条防止内存堆积）: {}", batch.size(), e.getMessage());
        }
    }

    private void flushHitCounts() {
        if (pendingHitCounts.isEmpty()) {
            return;
        }
        List<Map.Entry<String, Long>> updates = new ArrayList<>();
        for (String ip : new ArrayList<>(pendingHitCounts.keySet())) {
            AtomicLong counter = pendingHitCounts.remove(ip);
            if (counter != null) {
                long delta = counter.get();
                if (delta > 0) {
                    updates.add(Map.entry(ip, delta));
                }
            }
        }
        if (updates.isEmpty()) {
            return;
        }
        try {
            jdbcTemplate.batchUpdate(
                    "UPDATE blocked_ips SET hit_count = hit_count + ? WHERE ip = ?",
                    updates,
                    updates.size(),
                    (ps, entry) -> {
                        ps.setLong(1, entry.getValue());
                        ps.setString(2, entry.getKey());
                    }
            );
        } catch (Exception e) {
            log.debug("更新 blocked_ips 命中计数跳过: {}", e.getMessage());
        }
    }

    @Scheduled(fixedDelay = 60000)
    public void refreshBlockedCache() {
        try {
            List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                    "SELECT ip, expires_at FROM blocked_ips WHERE expires_at IS NULL OR expires_at > NOW()"
            );
            Map<String, BlockedIpEntry> next = new HashMap<>();
            for (Map<String, Object> row : rows) {
                String ip = row.get("ip") != null ? String.valueOf(row.get("ip")).trim() : "";
                if (ip.isEmpty() || isLoopbackIp(ip)) {
                    continue;
                }
                LocalDateTime expires = toLocalDateTime(row.get("expires_at"));
                next.put(ip, new BlockedIpEntry(ip, expires));
            }
            blockedCache.clear();
            blockedCache.putAll(next);
        } catch (Exception e) {
            log.debug("刷新 blocked_ips 缓存跳过（表可能尚未迁移）: {}", e.getMessage());
        }
    }

    @Scheduled(cron = "0 30 3 * * *")
    public void cleanupOldLogs() {
        try {
            int deletedLogs = jdbcTemplate.update(
                    "DELETE FROM site_access_logs WHERE created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)"
            );
            int deletedExpired = jdbcTemplate.update(
                    "DELETE FROM blocked_ips WHERE expires_at IS NOT NULL AND expires_at < NOW()"
            );
            refreshBlockedCache();
            log.info("定期清理完成：移除 {} 条超过 30 天的访问日志，{} 条过期封禁 IP", deletedLogs, deletedExpired);
        } catch (Exception e) {
            log.warn("定期清理访问日志失败: {}", e.getMessage());
        }
    }

    public boolean isBlocked(String rawIp) {
        String ip = normalizeIp(rawIp);
        if (isLoopbackIp(ip) || "unknown".equals(ip)) {
            return false;
        }
        BlockedIpEntry entry = blockedCache.get(ip);
        if (entry == null) {
            return false;
        }
        if (entry.isExpired(LocalDateTime.now())) {
            blockedCache.remove(ip);
            return false;
        }
        pendingHitCounts.computeIfAbsent(ip, k -> new AtomicLong(0)).incrementAndGet();
        return true;
    }

    public List<String> getActiveBlockedIps() {
        LocalDateTime now = LocalDateTime.now();
        List<String> result = new ArrayList<>();
        blockedCache.forEach((ip, entry) -> {
            if (entry.isExpired(now)) {
                blockedCache.remove(ip);
            } else if (!isLoopbackIp(ip)) {
                result.add(ip);
            }
        });
        result.sort(String::compareTo);
        return result;
    }

    public List<Map<String, Object>> listBlockedIps() {
        flushHitCounts();
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT id, ip, reason, operator, expires_at, hit_count, created_at, updated_at " +
                        "FROM blocked_ips ORDER BY created_at DESC"
        );
        LocalDateTime now = LocalDateTime.now();
        List<Map<String, Object>> list = new ArrayList<>(rows.size());
        for (Map<String, Object> r : rows) {
            Map<String, Object> item = new LinkedHashMap<>();
            LocalDateTime expiresAt = toLocalDateTime(r.get("expires_at"));
            boolean active = (expiresAt == null) || expiresAt.isAfter(now);
            item.put("id", r.get("id"));
            item.put("ip", r.get("ip"));
            item.put("reason", r.get("reason") == null ? "" : String.valueOf(r.get("reason")));
            item.put("operator", r.get("operator") == null ? "" : String.valueOf(r.get("operator")));
            item.put("expiresAt", expiresAt == null ? null : expiresAt.format(DT_FMT));
            item.put("hitCount", r.get("hit_count") instanceof Number n ? n.longValue() : 0L);
            item.put("active", active);
            LocalDateTime createdAt = toLocalDateTime(r.get("created_at"));
            item.put("createdAt", createdAt == null ? "" : createdAt.format(DT_FMT));
            list.add(item);
        }
        return list;
    }

    public Map<String, Object> banIp(String rawIp, String reason, Integer durationHours, String operator) {
        if (rawIp == null || rawIp.isBlank()) {
            throw new IllegalArgumentException("IP 地址不能为空");
        }
        String ip = normalizeIp(rawIp);
        if (!VALID_IP_PATTERN.matcher(ip).matches()) {
            throw new IllegalArgumentException("IP 地址格式无效");
        }
        if (isLoopbackIp(ip)) {
            throw new IllegalArgumentException("禁止封禁本地回环 IP");
        }
        String safeReason = truncate(reason == null ? "" : reason.trim(), 255);
        String safeOperator = truncate(operator == null ? "" : operator.trim(), 64);
        LocalDateTime expiresAt = (durationHours != null && durationHours > 0)
                ? LocalDateTime.now().plusHours(Math.min(durationHours, 24 * 365))
                : null;
        Timestamp expiresTs = expiresAt == null ? null : Timestamp.valueOf(expiresAt);

        jdbcTemplate.update(
                "INSERT INTO blocked_ips (ip, reason, operator, expires_at, hit_count) " +
                        "VALUES (?, ?, ?, ?, 0) " +
                        "ON DUPLICATE KEY UPDATE reason = VALUES(reason), operator = VALUES(operator), " +
                        "expires_at = VALUES(expires_at), updated_at = NOW()",
                ip, safeReason, safeOperator, expiresTs
        );
        blockedCache.put(ip, new BlockedIpEntry(ip, expiresAt));

        Map<String, Object> row = jdbcTemplate.queryForMap(
                "SELECT id, ip, reason, operator, expires_at, hit_count, created_at FROM blocked_ips WHERE ip = ? LIMIT 1",
                ip
        );
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", row.get("id"));
        result.put("ip", ip);
        result.put("reason", safeReason);
        result.put("operator", safeOperator);
        result.put("expiresAt", expiresAt == null ? null : expiresAt.format(DT_FMT));
        result.put("hitCount", row.get("hit_count") instanceof Number n ? n.longValue() : 0L);
        result.put("active", true);
        return result;
    }

    public String unbanIp(Long id) {
        if (id == null || id <= 0) {
            throw new IllegalArgumentException("无效的封禁记录 ID");
        }
        List<Map<String, Object>> found = jdbcTemplate.queryForList(
                "SELECT ip FROM blocked_ips WHERE id = ? LIMIT 1", id
        );
        if (found.isEmpty()) {
            return null;
        }
        String ip = String.valueOf(found.get(0).get("ip"));
        jdbcTemplate.update("DELETE FROM blocked_ips WHERE id = ?", id);
        blockedCache.remove(ip);
        pendingHitCounts.remove(ip);
        return ip;
    }

    public Map<String, Object> getOverview(int rawDays, String rawFilter, String rawKeyword) {
        flushNow();
        int days = Math.max(1, Math.min(30, rawDays));
        LocalDateTime since = LocalDateTime.now().minusDays(days);
        Timestamp sinceTs = Timestamp.valueOf(since);
        String filter = rawFilter == null ? "all" : rawFilter.trim().toLowerCase(Locale.ROOT);
        String keyword = rawKeyword == null ? "" : rawKeyword.trim();

        Map<String, Object> overview = new LinkedHashMap<>();
        overview.put("days", days);

        // 1. Summary KPIs
        Map<String, Object> sumRow = jdbcTemplate.queryForMap(
                "SELECT " +
                        "COUNT(*) AS total_req, " +
                        "SUM(CASE WHEN source = 'page' THEN 1 ELSE 0 END) AS page_views, " +
                        "SUM(CASE WHEN source = 'api' THEN 1 ELSE 0 END) AS api_req, " +
                        "COUNT(DISTINCT ip) AS unique_ips, " +
                        "COUNT(DISTINCT CASE WHEN visitor_id <> '' THEN visitor_id ELSE ip END) AS unique_visitors, " +
                        "SUM(CASE WHEN is_authenticated = 0 THEN 1 ELSE 0 END) AS guest_req, " +
                        "SUM(CASE WHEN is_bot = 1 THEN 1 ELSE 0 END) AS bot_req, " +
                        "COALESCE(SUM(bytes_sent), 0) AS total_bytes, " +
                        "SUM(CASE WHEN status_code = 403 THEN 1 ELSE 0 END) AS blocked_req " +
                        "FROM site_access_logs WHERE created_at >= ?",
                sinceTs
        );

        Map<String, Object> todayRow = jdbcTemplate.queryForMap(
                "SELECT " +
                        "SUM(CASE WHEN source = 'page' THEN 1 ELSE 0 END) AS today_pv, " +
                        "COUNT(DISTINCT ip) AS today_uv, " +
                        "COALESCE(SUM(bytes_sent), 0) AS today_bytes " +
                        "FROM site_access_logs WHERE created_at >= CURDATE()"
        );

        long totalReq = toLong(sumRow.get("total_req"));
        long guestReq = toLong(sumRow.get("guest_req"));
        long botReq = toLong(sumRow.get("bot_req"));

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalRequests", totalReq);
        summary.put("pageViews", toLong(sumRow.get("page_views")));
        summary.put("apiRequests", toLong(sumRow.get("api_req")));
        summary.put("uniqueIps", toLong(sumRow.get("unique_ips")));
        summary.put("uniqueVisitors", toLong(sumRow.get("unique_visitors")));
        summary.put("guestRequests", guestReq);
        summary.put("guestRatio", totalReq > 0 ? Math.round((guestReq * 1000.0) / totalReq) / 10.0 : 0.0);
        summary.put("botRequests", botReq);
        summary.put("botRatio", totalReq > 0 ? Math.round((botReq * 1000.0) / totalReq) / 10.0 : 0.0);
        summary.put("totalBytes", toLong(sumRow.get("total_bytes")));
        summary.put("blockedRequests", toLong(sumRow.get("blocked_req")));
        summary.put("todayPv", toLong(todayRow.get("today_pv")));
        summary.put("todayUv", toLong(todayRow.get("today_uv")));
        summary.put("todayBytes", toLong(todayRow.get("today_bytes")));
        summary.put("activeBlockedIps", getActiveBlockedIps().size());
        overview.put("summary", summary);

        // 2. Daily trend (zero-filled for continuous axis)
        List<Map<String, Object>> trendRows = jdbcTemplate.queryForList(
                "SELECT DATE(created_at) AS d, " +
                        "SUM(CASE WHEN source = 'page' THEN 1 ELSE 0 END) AS page_views, " +
                        "SUM(CASE WHEN source = 'api' THEN 1 ELSE 0 END) AS api_req, " +
                        "COUNT(DISTINCT ip) AS unique_ips, " +
                        "SUM(CASE WHEN is_bot = 1 THEN 1 ELSE 0 END) AS bot_req, " +
                        "COALESCE(SUM(bytes_sent), 0) AS total_bytes " +
                        "FROM site_access_logs WHERE created_at >= ? " +
                        "GROUP BY DATE(created_at) ORDER BY d ASC",
                sinceTs
        );
        Map<String, Map<String, Object>> byDate = new HashMap<>();
        for (Map<String, Object> r : trendRows) {
            String d = String.valueOf(r.get("d"));
            byDate.put(d, r);
        }
        List<Map<String, Object>> dailyTrend = new ArrayList<>();
        LocalDate startDate = LocalDate.now().minusDays(days - 1L);
        for (int i = 0; i < days; i++) {
            String d = startDate.plusDays(i).format(DATE_FMT);
            Map<String, Object> r = byDate.get(d);
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("date", d);
            item.put("pageViews", r == null ? 0L : toLong(r.get("page_views")));
            item.put("apiRequests", r == null ? 0L : toLong(r.get("api_req")));
            item.put("uniqueIps", r == null ? 0L : toLong(r.get("unique_ips")));
            item.put("botRequests", r == null ? 0L : toLong(r.get("bot_req")));
            item.put("totalBytes", r == null ? 0L : toLong(r.get("total_bytes")));
            dailyTrend.add(item);
        }
        overview.put("dailyTrend", dailyTrend);

        // 3. Top bandwidth-consuming paths
        List<Map<String, Object>> pathRows = jdbcTemplate.queryForList(
                "SELECT path, source, COUNT(*) AS hits, COUNT(DISTINCT ip) AS unique_ips, " +
                        "SUM(CASE WHEN is_authenticated = 0 THEN 1 ELSE 0 END) AS guest_hits, " +
                        "SUM(CASE WHEN is_bot = 1 THEN 1 ELSE 0 END) AS bot_hits, " +
                        "COALESCE(SUM(bytes_sent), 0) AS total_bytes, " +
                        "ROUND(AVG(duration_ms)) AS avg_duration_ms " +
                        "FROM site_access_logs WHERE created_at >= ? " +
                        "GROUP BY path, source " +
                        "ORDER BY total_bytes DESC, hits DESC LIMIT 15",
                sinceTs
        );
        List<Map<String, Object>> topPaths = new ArrayList<>(pathRows.size());
        for (Map<String, Object> r : pathRows) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("path", String.valueOf(r.get("path")));
            item.put("source", String.valueOf(r.get("source")));
            item.put("hits", toLong(r.get("hits")));
            item.put("uniqueIps", toLong(r.get("unique_ips")));
            item.put("guestHits", toLong(r.get("guest_hits")));
            item.put("botHits", toLong(r.get("bot_hits")));
            item.put("totalBytes", toLong(r.get("total_bytes")));
            item.put("avgDurationMs", toLong(r.get("avg_duration_ms")));
            topPaths.add(item);
        }
        overview.put("topPaths", topPaths);

        // 4. Top active IPs
        Set<String> activeBlockedSet = new HashSet<>(getActiveBlockedIps());
        List<Map<String, Object>> ipRows = jdbcTemplate.queryForList(
                "SELECT ip, COUNT(*) AS hits, " +
                        "SUM(CASE WHEN source = 'page' THEN 1 ELSE 0 END) AS page_views, " +
                        "COALESCE(SUM(bytes_sent), 0) AS total_bytes, " +
                        "SUM(CASE WHEN is_authenticated = 0 THEN 1 ELSE 0 END) AS guest_hits, " +
                        "SUM(CASE WHEN is_bot = 1 THEN 1 ELSE 0 END) AS bot_hits, " +
                        "MAX(CASE WHEN bot_name <> '' THEN bot_name ELSE '' END) AS top_bot_name, " +
                        "MAX(created_at) AS last_seen " +
                        "FROM site_access_logs WHERE created_at >= ? " +
                        "GROUP BY ip ORDER BY hits DESC LIMIT 20",
                sinceTs
        );
        List<Map<String, Object>> topIps = new ArrayList<>(ipRows.size());
        for (Map<String, Object> r : ipRows) {
            String ip = String.valueOf(r.get("ip"));
            LocalDateTime lastSeen = toLocalDateTime(r.get("last_seen"));
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("ip", ip);
            item.put("hits", toLong(r.get("hits")));
            item.put("pageViews", toLong(r.get("page_views")));
            item.put("totalBytes", toLong(r.get("total_bytes")));
            item.put("guestHits", toLong(r.get("guest_hits")));
            item.put("botHits", toLong(r.get("bot_hits")));
            item.put("topBotName", r.get("top_bot_name") == null ? "" : String.valueOf(r.get("top_bot_name")));
            item.put("lastSeen", lastSeen == null ? "" : lastSeen.format(DT_FMT));
            item.put("isBlocked", activeBlockedSet.contains(ip));
            item.put("isLoopback", isLoopbackIp(ip));
            topIps.add(item);
        }
        overview.put("topIps", topIps);

        // 5. Bot / Crawler breakdown
        List<Map<String, Object>> botRows = jdbcTemplate.queryForList(
                "SELECT CASE WHEN is_bot = 1 THEN (CASE WHEN bot_name <> '' THEN bot_name ELSE 'GenericBot' END) ELSE '正常浏览器' END AS name, " +
                        "COUNT(*) AS hits, COALESCE(SUM(bytes_sent), 0) AS total_bytes " +
                        "FROM site_access_logs WHERE created_at >= ? " +
                        "GROUP BY name ORDER BY hits DESC LIMIT 12",
                sinceTs
        );
        List<Map<String, Object>> botBreakdown = new ArrayList<>(botRows.size());
        for (Map<String, Object> r : botRows) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("name", String.valueOf(r.get("name")));
            item.put("hits", toLong(r.get("hits")));
            item.put("totalBytes", toLong(r.get("total_bytes")));
            botBreakdown.add(item);
        }
        overview.put("botBreakdown", botBreakdown);

        // 6. Recent logs with filter & keyword
        StringBuilder sql = new StringBuilder(
                "SELECT id, source, ip, path, method, status_code, bytes_sent, duration_ms, " +
                        "is_authenticated, user_id, visitor_id, is_bot, bot_name, device_type, user_agent, referer, created_at " +
                        "FROM site_access_logs WHERE created_at >= ? "
        );
        List<Object> params = new ArrayList<>();
        params.add(sinceTs);

        switch (filter) {
            case "guest" -> sql.append("AND is_authenticated = 0 ");
            case "page" -> sql.append("AND source = 'page' ");
            case "bot" -> sql.append("AND is_bot = 1 ");
            case "error" -> sql.append("AND status_code >= 400 ");
            case "blocked" -> sql.append("AND status_code = 403 ");
            default -> { }
        }
        if (!keyword.isEmpty()) {
            sql.append("AND (ip LIKE ? OR path LIKE ? OR bot_name LIKE ?) ");
            String like = "%" + keyword + "%";
            params.add(like);
            params.add(like);
            params.add(like);
        }
        sql.append("ORDER BY created_at DESC, id DESC LIMIT 80");

        List<Map<String, Object>> logRows = jdbcTemplate.queryForList(sql.toString(), params.toArray());
        List<Map<String, Object>> recentLogs = new ArrayList<>(logRows.size());
        for (Map<String, Object> r : logRows) {
            LocalDateTime createdAt = toLocalDateTime(r.get("created_at"));
            String ip = String.valueOf(r.get("ip"));
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", r.get("id"));
            item.put("source", String.valueOf(r.get("source")));
            item.put("ip", ip);
            item.put("path", String.valueOf(r.get("path")));
            item.put("method", String.valueOf(r.get("method")));
            item.put("statusCode", toLong(r.get("status_code")));
            item.put("bytesSent", toLong(r.get("bytes_sent")));
            item.put("durationMs", toLong(r.get("duration_ms")));
            item.put("isAuthenticated", toLong(r.get("is_authenticated")) == 1L);
            item.put("userId", r.get("user_id"));
            item.put("visitorId", r.get("visitor_id") == null ? "" : String.valueOf(r.get("visitor_id")));
            item.put("isBot", toLong(r.get("is_bot")) == 1L);
            item.put("botName", r.get("bot_name") == null ? "" : String.valueOf(r.get("bot_name")));
            item.put("deviceType", r.get("device_type") == null ? "desktop" : String.valueOf(r.get("device_type")));
            item.put("userAgent", r.get("user_agent") == null ? "" : String.valueOf(r.get("user_agent")));
            item.put("referer", r.get("referer") == null ? "" : String.valueOf(r.get("referer")));
            item.put("isBlocked", activeBlockedSet.contains(ip));
            item.put("isLoopback", isLoopbackIp(ip));
            item.put("createdAt", createdAt == null ? "" : createdAt.format(DT_FMT));
            recentLogs.add(item);
        }
        overview.put("recentLogs", recentLogs);

        return overview;
    }

    private static long toLong(Object v) {
        if (v instanceof Number n) {
            return n.longValue();
        }
        if (v == null) {
            return 0L;
        }
        try {
            return Long.parseLong(String.valueOf(v));
        } catch (NumberFormatException ignored) {
            return 0L;
        }
    }

    private static LocalDateTime toLocalDateTime(Object v) {
        if (v instanceof Timestamp ts) {
            return ts.toLocalDateTime();
        }
        if (v instanceof LocalDateTime ldt) {
            return ldt;
        }
        return null;
    }

    private static String truncate(String s, int maxLen) {
        if (s == null) {
            return "";
        }
        return s.length() <= maxLen ? s : s.substring(0, maxLen);
    }
}
