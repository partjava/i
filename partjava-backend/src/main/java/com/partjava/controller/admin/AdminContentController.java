package com.partjava.controller.admin;

import com.partjava.common.api.ApiResponse;
import com.partjava.entity.PdfBook;
import com.partjava.service.CustomCourseService;
import com.partjava.service.PdfBookService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyRole('ADMIN', 'OWNER')")
public class AdminContentController {

    private final JdbcTemplate jdbcTemplate;
    private final PdfBookService pdfBookService;
    private final CustomCourseService customCourseService;
    private final AdminStatsController adminStatsController;

    public AdminContentController(
            JdbcTemplate jdbcTemplate,
            PdfBookService pdfBookService,
            CustomCourseService customCourseService,
            AdminStatsController adminStatsController) {
        this.jdbcTemplate = jdbcTemplate;
        this.pdfBookService = pdfBookService;
        this.customCourseService = customCourseService;
        this.adminStatsController = adminStatsController;
    }

    private long queryLong(String sql, Object... args) {
        try {
            Long val = jdbcTemplate.queryForObject(sql, Long.class, args);
            return val != null ? val : 0L;
        } catch (Exception ignored) {
            return 0L;
        }
    }

    // ==================== 1. PDF 图书馆管理 ====================

    @GetMapping("/pdf-books")
    public ApiResponse<Map<String, Object>> listAdminPdfBooks(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int limit,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "all") String scope) {
        int safePage = Math.max(1, page);
        int safeLimit = Math.min(100, Math.max(1, limit));
        int offset = (safePage - 1) * safeLimit;

        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if ("user".equalsIgnoreCase(scope)) {
            where.append(" AND b.is_demo = 0");
        } else if ("demo".equalsIgnoreCase(scope)) {
            where.append(" AND b.is_demo = 1");
        }

        if (search != null && !search.trim().isEmpty()) {
            String kw = "%" + search.trim() + "%";
            where.append(" AND (b.title LIKE ? OR b.original_filename LIKE ? OR b.category LIKE ? OR u.username LIKE ?)");
            params.add(kw);
            params.add(kw);
            params.add(kw);
            params.add(kw);
        }

        long total = queryLong(
                "SELECT COUNT(*) FROM pdf_books b LEFT JOIN users u ON b.user_id = u.id" + where,
                params.toArray()
        );

        List<Object> queryParams = new ArrayList<>(params);
        queryParams.add(safeLimit);
        queryParams.add(offset);

        List<Map<String, Object>> records = jdbcTemplate.queryForList(
                "SELECT b.id, b.user_id AS userId, b.title, b.original_filename AS originalFilename, " +
                        "b.file_size AS fileSize, b.page_count AS pageCount, b.last_page AS lastPage, " +
                        "b.category, b.reading_seconds AS readingSeconds, b.is_demo AS isDemo, " +
                        "b.author, b.license_note AS licenseNote, b.created_at AS createdAt, b.updated_at AS updatedAt, " +
                        "u.username AS username, u.name AS nickname " +
                        "FROM pdf_books b LEFT JOIN users u ON b.user_id = u.id" +
                        where +
                        " ORDER BY b.is_demo ASC, b.created_at DESC, b.id DESC LIMIT ? OFFSET ?",
                queryParams.toArray()
        );

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalBooks", queryLong("SELECT COUNT(*) FROM pdf_books"));
        stats.put("userBooks", queryLong("SELECT COUNT(*) FROM pdf_books WHERE is_demo = 0"));
        stats.put("demoBooks", queryLong("SELECT COUNT(*) FROM pdf_books WHERE is_demo = 1"));
        stats.put("totalBytes", queryLong("SELECT COALESCE(SUM(file_size), 0) FROM pdf_books"));
        stats.put("userBytes", queryLong("SELECT COALESCE(SUM(file_size), 0) FROM pdf_books WHERE is_demo = 0"));

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("records", records);
        resp.put("total", total);
        resp.put("current", safePage);
        resp.put("size", safeLimit);
        resp.put("stats", stats);
        return ApiResponse.success(resp);
    }

    @DeleteMapping("/pdf-books/{id}")
    public ApiResponse<Void> deleteAdminPdfBook(
            @PathVariable("id") Long bookId,
            @RequestParam(defaultValue = "false") boolean allowDemo) {
        PdfBook deleted = pdfBookService.adminDeleteBook(bookId, allowDemo);
        adminStatsController.recordAuditLog(
                "WARN",
                "下架并清理 PDF 图书 #" + bookId + "《" + deleted.getTitle() + "》(UID-" + deleted.getUserId() + ")"
        );
        return ApiResponse.success(null);
    }

    // ==================== 2. 自建翻书课程与学科分类管理 ====================

    @GetMapping("/courses")
    public ApiResponse<Map<String, Object>> listAdminCourses(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "all") String visibility) {
        List<Map<String, Object>> allCourses = customCourseService.listVisibleCourses(null, true);
        List<Map<String, Object>> categories = customCourseService.listCategories();

        String kw = search != null ? search.trim().toLowerCase(Locale.ROOT) : "";
        List<Map<String, Object>> filtered = new ArrayList<>();
        int publicCount = 0;
        int totalChapters = 0;

        for (Map<String, Object> c : allCourses) {
            boolean pub = Boolean.TRUE.equals(c.get("isPublic"));
            if (pub) publicCount++;
            Object chCnt = c.get("chapterCount");
            if (chCnt instanceof Number num) {
                totalChapters += num.intValue();
            }

            if ("public".equalsIgnoreCase(visibility) && !pub) continue;
            if ("private".equalsIgnoreCase(visibility) && pub) continue;

            if (!kw.isEmpty()) {
                String title = String.valueOf(c.getOrDefault("title", "")).toLowerCase(Locale.ROOT);
                String slug = String.valueOf(c.getOrDefault("slug", "")).toLowerCase(Locale.ROOT);
                String cat = String.valueOf(c.getOrDefault("category", "")).toLowerCase(Locale.ROOT);
                String author = String.valueOf(c.getOrDefault("authorName", "")).toLowerCase(Locale.ROOT);
                if (!title.contains(kw) && !slug.contains(kw) && !cat.contains(kw) && !author.contains(kw)) {
                    continue;
                }
            }
            filtered.add(c);
        }

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalCourses", allCourses.size());
        stats.put("publicCourses", publicCount);
        stats.put("privateCourses", allCourses.size() - publicCount);
        stats.put("totalChapters", totalChapters);
        stats.put("totalCategories", categories.size());

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("courses", filtered);
        resp.put("categories", categories);
        resp.put("stats", stats);
        return ApiResponse.success(resp);
    }

    @PutMapping("/courses/{id}/visibility")
    public ApiResponse<Map<String, Object>> toggleCourseVisibility(
            @PathVariable("id") Long courseId,
            @RequestBody Map<String, Object> body) {
        Map<String, Object> updated = customCourseService.updateCourse(courseId, 0, true, body);
        boolean pub = Boolean.TRUE.equals(updated.get("isPublic"));
        adminStatsController.recordAuditLog(
                "INFO",
                "切换自建课程 #" + courseId + "《" + updated.get("title") + "》为" + (pub ? "公开" : "私密下架")
        );
        return ApiResponse.success(updated);
    }

    @DeleteMapping("/courses/{id}")
    public ApiResponse<Void> deleteAdminCourse(@PathVariable("id") Long courseId) {
        String title = "";
        try {
            title = jdbcTemplate.queryForObject("SELECT title FROM custom_courses WHERE id = ?", String.class, courseId);
        } catch (Exception ignored) {
        }
        customCourseService.deleteCourse(courseId, 0, true);
        adminStatsController.recordAuditLog("WARN", "删除自建课程 #" + courseId + (title != null && !title.isEmpty() ? "《" + title + "》" : ""));
        return ApiResponse.success(null);
    }

    @DeleteMapping("/courses/categories/{id}")
    public ApiResponse<Void> deleteAdminCourseCategory(@PathVariable("id") Long categoryId) {
        customCourseService.deleteCategory(categoryId, 0, true);
        adminStatsController.recordAuditLog("WARN", "删除空自定义课程学科分类 #" + categoryId);
        return ApiResponse.success(null);
    }

    // ==================== 3. 社区评论审核 ====================

    @GetMapping("/comments")
    public ApiResponse<Map<String, Object>> listAdminComments(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int limit,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long noteId) {
        int safePage = Math.max(1, page);
        int safeLimit = Math.min(100, Math.max(1, limit));
        int offset = (safePage - 1) * safeLimit;

        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (noteId != null) {
            where.append(" AND c.note_id = ?");
            params.add(noteId);
        }
        if (search != null && !search.trim().isEmpty()) {
            String kw = "%" + search.trim() + "%";
            where.append(" AND (c.content LIKE ? OR u.username LIKE ? OR n.title LIKE ?)");
            params.add(kw);
            params.add(kw);
            params.add(kw);
        }

        long total = queryLong(
                "SELECT COUNT(*) FROM comments c " +
                        "LEFT JOIN users u ON c.user_id = u.id " +
                        "LEFT JOIN notes n ON c.note_id = n.id" + where,
                params.toArray()
        );

        List<Object> queryParams = new ArrayList<>(params);
        queryParams.add(safeLimit);
        queryParams.add(offset);

        List<Map<String, Object>> records = jdbcTemplate.queryForList(
                "SELECT c.id, c.note_id AS noteId, c.user_id AS userId, c.content, " +
                        "c.parent_id AS parentId, c.created_at AS createdAt, " +
                        "u.username AS username, u.name AS nickname, n.title AS noteTitle " +
                        "FROM comments c " +
                        "LEFT JOIN users u ON c.user_id = u.id " +
                        "LEFT JOIN notes n ON c.note_id = n.id" +
                        where +
                        " ORDER BY c.created_at DESC, c.id DESC LIMIT ? OFFSET ?",
                queryParams.toArray()
        );

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("records", records);
        resp.put("total", total);
        resp.put("current", safePage);
        resp.put("size", safeLimit);
        return ApiResponse.success(resp);
    }

    @DeleteMapping("/comments/{id}")
    public ApiResponse<Void> deleteAdminComment(@PathVariable("id") Long commentId) {
        List<Map<String, Object>> found = jdbcTemplate.queryForList(
                "SELECT id, note_id, content FROM comments WHERE id = ?",
                commentId
        );
        if (found.isEmpty()) {
            throw new IllegalArgumentException("评论不存在");
        }
        try {
            jdbcTemplate.update(
                    "DELETE FROM comment_likes WHERE comment_id = ? OR comment_id IN (SELECT id FROM comments WHERE parent_id = ?)",
                    commentId, commentId
            );
        } catch (Exception ignored) {
        }
        jdbcTemplate.update("DELETE FROM comments WHERE parent_id = ?", commentId);
        jdbcTemplate.update("DELETE FROM comments WHERE id = ?", commentId);

        String preview = String.valueOf(found.get(0).getOrDefault("content", ""));
        if (preview.length() > 30) preview = preview.substring(0, 30) + "…";
        adminStatsController.recordAuditLog("WARN", "删除违规评论 #" + commentId + " (" + preview + ")");
        return ApiResponse.success(null);
    }

    // ==================== 4. AI 对话与用量监控 ====================

    @GetMapping("/ai-usage")
    public ApiResponse<Map<String, Object>> getAdminAiUsage(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int limit,
            @RequestParam(required = false) String search) {
        int safePage = Math.max(1, page);
        int safeLimit = Math.min(100, Math.max(1, limit));
        int offset = (safePage - 1) * safeLimit;

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalConversations", queryLong("SELECT COUNT(*) FROM ai_conversations"));
        summary.put("totalMessages", queryLong("SELECT COUNT(*) FROM ai_messages"));
        summary.put("userMessages", queryLong("SELECT COUNT(*) FROM ai_messages WHERE role = 'user'"));
        summary.put("assistantMessages", queryLong("SELECT COUNT(*) FROM ai_messages WHERE role = 'assistant'"));
        summary.put("todayMessages", queryLong("SELECT COUNT(*) FROM ai_messages WHERE created_at >= CURDATE()"));
        summary.put("activeAiUsers7d", queryLong("SELECT COUNT(DISTINCT user_id) FROM ai_conversations WHERE updated_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)"));

        Map<String, Long> convByDate = new HashMap<>();
        Map<String, Long> msgByDate = new HashMap<>();
        try {
            for (Map<String, Object> row : jdbcTemplate.queryForList(
                    "SELECT DATE(created_at) AS d, COUNT(*) AS cnt FROM ai_conversations " +
                            "WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) GROUP BY DATE(created_at)"
            )) {
                if (row.get("d") != null && row.get("cnt") != null) {
                    convByDate.put(String.valueOf(row.get("d")), ((Number) row.get("cnt")).longValue());
                }
            }
        } catch (Exception ignored) {
        }
        try {
            for (Map<String, Object> row : jdbcTemplate.queryForList(
                    "SELECT DATE(created_at) AS d, COUNT(*) AS cnt FROM ai_messages " +
                            "WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) GROUP BY DATE(created_at)"
            )) {
                if (row.get("d") != null && row.get("cnt") != null) {
                    msgByDate.put(String.valueOf(row.get("d")), ((Number) row.get("cnt")).longValue());
                }
            }
        } catch (Exception ignored) {
        }

        List<Map<String, Object>> dailyTrend = new ArrayList<>();
        LocalDate today = LocalDate.now();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MM-dd");
        for (int i = 6; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            String key = d.toString();
            Map<String, Object> pt = new LinkedHashMap<>();
            pt.put("date", key);
            pt.put("day", i == 0 ? "今日" : d.format(fmt));
            pt.put("conversations", convByDate.getOrDefault(key, 0L));
            pt.put("messages", msgByDate.getOrDefault(key, 0L));
            dailyTrend.add(pt);
        }
        summary.put("dailyTrend", dailyTrend);

        StringBuilder where = new StringBuilder(" WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (search != null && !search.trim().isEmpty()) {
            String kw = "%" + search.trim() + "%";
            where.append(" AND (c.title LIKE ? OR u.username LIKE ? OR u.name LIKE ?)");
            params.add(kw);
            params.add(kw);
            params.add(kw);
        }

        long total = queryLong(
                "SELECT COUNT(*) FROM ai_conversations c LEFT JOIN users u ON c.user_id = u.id" + where,
                params.toArray()
        );

        List<Object> queryParams = new ArrayList<>(params);
        queryParams.add(safeLimit);
        queryParams.add(offset);

        List<Map<String, Object>> records = jdbcTemplate.queryForList(
                "SELECT c.id, c.user_id AS userId, c.title, c.created_at AS createdAt, c.updated_at AS updatedAt, " +
                        "u.username AS username, u.name AS nickname, " +
                        "(SELECT COUNT(*) FROM ai_messages m WHERE m.conversation_id = c.id) AS messageCount, " +
                        "(SELECT LEFT(m.content, 120) FROM ai_messages m WHERE m.conversation_id = c.id ORDER BY m.id ASC LIMIT 1) AS firstPrompt " +
                        "FROM ai_conversations c LEFT JOIN users u ON c.user_id = u.id" +
                        where +
                        " ORDER BY c.updated_at DESC, c.id DESC LIMIT ? OFFSET ?",
                queryParams.toArray()
        );

        Map<String, Object> conversations = new LinkedHashMap<>();
        conversations.put("records", records);
        conversations.put("total", total);
        conversations.put("current", safePage);
        conversations.put("size", safeLimit);

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("summary", summary);
        resp.put("conversations", conversations);
        return ApiResponse.success(resp);
    }

    @GetMapping("/ai-usage/conversations/{id}/messages")
    public ApiResponse<List<Map<String, Object>>> getAdminConversationMessages(@PathVariable("id") Long convId) {
        List<Map<String, Object>> msgs = jdbcTemplate.queryForList(
                "SELECT id, conversation_id AS conversationId, role, content, created_at AS createdAt " +
                        "FROM ai_messages WHERE conversation_id = ? ORDER BY id ASC",
                convId
        );
        return ApiResponse.success(msgs);
    }

    @DeleteMapping("/ai-usage/conversations/{id}")
    public ApiResponse<Void> deleteAdminConversation(@PathVariable("id") Long convId) {
        jdbcTemplate.update("DELETE FROM ai_messages WHERE conversation_id = ?", convId);
        int affected = jdbcTemplate.update("DELETE FROM ai_conversations WHERE id = ?", convId);
        if (affected == 0) {
            throw new IllegalArgumentException("对话会话不存在");
        }
        adminStatsController.recordAuditLog("WARN", "删除违规 AI 对话归档 #" + convId);
        return ApiResponse.success(null);
    }
}
