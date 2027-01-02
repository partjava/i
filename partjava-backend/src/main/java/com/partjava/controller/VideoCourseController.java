package com.partjava.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.partjava.common.api.ApiResponse;
import com.partjava.common.util.VipAccessUtils;
import com.partjava.controller.admin.AdminStatsController;
import com.partjava.entity.User;
import com.partjava.repository.UserMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.Duration;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@RestController
public class VideoCourseController {

    private static final Pattern BVID_PATTERN = Pattern.compile("(BV[0-9A-Za-z]{8,14})");
    private static final Pattern PAGE_PATTERN = Pattern.compile("[?&](?:p|page)=(\\d+)");
    private static final Pattern BRACKET_TITLE_PATTERN = Pattern.compile("[【\\[]([^】\\]]+)[】\\]]");
    private static final Pattern COURSE_INDEX_TITLE_PATTERN = Pattern.compile("^([^_\\-—:：]+?)[_\\-—]\\s*0*(\\d+)(?:\\s*[：:\\-—\\s]\\s*(.+))?$");
    private static final Pattern DURATION_PATTERN = Pattern.compile("^(\\d{1,3}):(\\d{2})(?::(\\d{2}))?$");

    private final JdbcTemplate jdbcTemplate;
    private final UserMapper userMapper;
    private final AdminStatsController adminStatsController;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public VideoCourseController(
            JdbcTemplate jdbcTemplate,
            UserMapper userMapper,
            AdminStatsController adminStatsController,
            ObjectMapper objectMapper) {
        this.jdbcTemplate = jdbcTemplate;
        this.userMapper = userMapper;
        this.adminStatsController = adminStatsController;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(3))
                .build();
    }

    // ==================== 公开课程列表与详情（免登录可浏览） ====================

    @GetMapping("/api/video-courses")
    public ApiResponse<List<Map<String, Object>>> listPublishedCourses() {
        List<Map<String, Object>> courses = jdbcTemplate.queryForList(
                "SELECT id, slug, title, subtitle, category, cover_url AS coverUrl, description, sort_order AS sortOrder, " +
                        "is_published AS isPublished, author_id AS authorId, author_email AS authorEmail, author_name AS authorName, " +
                        "created_at AS createdAt, updated_at AS updatedAt " +
                        "FROM video_courses WHERE is_published = 1 ORDER BY sort_order ASC, id DESC"
        );
        attachLessonSummaries(courses, false);
        return ApiResponse.success(courses);
    }

    @GetMapping("/api/video-courses/{slug}")
    public ApiResponse<Map<String, Object>> getPublishedCourseDetail(@PathVariable String slug) {
        List<Map<String, Object>> found = jdbcTemplate.queryForList(
                "SELECT id, slug, title, subtitle, category, cover_url AS coverUrl, description, sort_order AS sortOrder, " +
                        "is_published AS isPublished, author_id AS authorId, author_email AS authorEmail, author_name AS authorName, " +
                        "created_at AS createdAt, updated_at AS updatedAt " +
                        "FROM video_courses WHERE slug = ? AND is_published = 1 LIMIT 1",
                slug
        );
        if (found.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "未找到对应的已发布视频课程");
        }
        Map<String, Object> course = new LinkedHashMap<>(found.get(0));
        long courseId = ((Number) course.get("id")).longValue();
        List<Map<String, Object>> lessons = queryCourseLessons(courseId);
        course.put("lessons", lessons);
        course.put("lessonCount", lessons.size());
        course.put("totalDurationText", formatTotalDuration(lessons));
        return ApiResponse.success(course);
    }

    // ==================== 永久共创 VIP / 官方共创公开视频（全站公开 · 无私密视频） ====================

    private User resolveCurrentUser(Integer userId) {
        if (userId != null) {
            User byId = userMapper.selectById(userId.longValue());
            if (byId != null) {
                return byId;
            }
        }
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getName() != null && !auth.getName().isBlank()) {
            return userMapper.selectOne(new LambdaQueryWrapper<User>().eq(User::getUsername, auth.getName()));
        }
        return null;
    }

    @PostMapping("/api/video-courses")
    @org.springframework.transaction.annotation.Transactional(rollbackFor = Exception.class)
    public ApiResponse<Map<String, Object>> createPublicCourseByVip3OrOfficial(
            @RequestAttribute(value = "userId", required = false) Integer userId,
            @RequestBody Map<String, Object> body) {
        User caller = resolveCurrentUser(userId);
        VipAccessUtils.requireVipLevel(caller, 3, "共创发布公开视频课程");
        Map<String, Object> publicBody = new LinkedHashMap<>(body);
        publicBody.put("isPublished", true);
        return createCourse(caller.getId() != null ? caller.getId().intValue() : userId, publicBody);
    }

    @PostMapping("/api/video-courses/{courseId}/lessons/batch")
    @org.springframework.transaction.annotation.Transactional(rollbackFor = Exception.class)
    public ApiResponse<Map<String, Object>> batchAddPublicLessonsByVip3OrOfficial(
            @RequestAttribute(value = "userId", required = false) Integer userId,
            @PathVariable Long courseId,
            @RequestBody Map<String, Object> body) {
        User caller = resolveCurrentUser(userId);
        VipAccessUtils.requireVipLevel(caller, 3, "向公开视频课程追加课时");
        Map<String, Object> course = findCourseByIdOrThrow(courseId);
        boolean published = parseBooleanFlag(course.get("isPublished"), false);
        if (!published && !VipAccessUtils.isAdminOrOwner(caller)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "仅官方管理员可向未公开课程追加课时");
        }
        return batchAddLessons(courseId, body);
    }

    @PostMapping("/api/video-courses/resolve-bilibili")
    public ApiResponse<Map<String, Object>> resolveBilibiliByVip3OrOfficial(
            @RequestAttribute(value = "userId", required = false) Integer userId,
            @RequestBody Map<String, Object> body) {
        User caller = resolveCurrentUser(userId);
        VipAccessUtils.requireVipLevel(caller, 3, "解析 B 站视频链接");
        return resolveBilibili(body);
    }

    // ==================== 官方管理员 / CEO 课程与课时维护 ====================

    @GetMapping("/api/admin/video-courses")
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER')")
    public ApiResponse<List<Map<String, Object>>> listAdminCourses() {
        List<Map<String, Object>> courses = jdbcTemplate.queryForList(
                "SELECT id, slug, title, subtitle, category, cover_url AS coverUrl, description, sort_order AS sortOrder, " +
                        "is_published AS isPublished, author_id AS authorId, author_email AS authorEmail, author_name AS authorName, " +
                        "created_at AS createdAt, updated_at AS updatedAt " +
                        "FROM video_courses ORDER BY sort_order ASC, id DESC"
        );
        attachLessonSummaries(courses, true);
        return ApiResponse.success(courses);
    }

    @PostMapping("/api/admin/video-courses")
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER')")
    @org.springframework.transaction.annotation.Transactional(rollbackFor = Exception.class)
    public ApiResponse<Map<String, Object>> createCourse(
            @RequestAttribute(value = "userId", required = false) Integer userId,
            @RequestBody Map<String, Object> body) {
        String title = trimToEmpty(body.get("title"));
        String shareText = trimToEmpty(body.get("shareText"));

        List<Map<String, Object>> parsedLessons = parseBatchInput(shareText);
        if (title.isEmpty() && !parsedLessons.isEmpty()) {
            title = trimToEmpty(parsedLessons.get(0).get("courseName"));
        }
        if (title.isEmpty()) {
            throw new IllegalArgumentException("课程标题不能为空");
        }

        String subtitle = trimToEmpty(body.get("subtitle"));
        String category = defaultIfBlank(trimToEmpty(body.get("category")), "计算机");
        String coverUrl = normalizeHttpsUrl(trimToEmpty(body.get("coverUrl")));
        String description = trimToEmpty(body.get("description"));
        int sortOrder = parseInt(body.get("sortOrder"), 10);
        int isPublished = parseBooleanFlag(body.get("isPublished"), true) ? 1 : 0;
        String rawSlug = trimToEmpty(body.get("slug"));
        String slug = ensureUniqueSlug(rawSlug.isEmpty() ? slugify(title) : slugify(rawSlug));
        String defaultLinkedPath = trimToEmpty(body.get("defaultLinkedPath"));

        if (coverUrl.isEmpty() && !parsedLessons.isEmpty()) {
            coverUrl = normalizeHttpsUrl(trimToEmpty(parsedLessons.get(0).get("coverUrl")));
        }

        User author = userId != null ? userMapper.selectById(userId.longValue()) : null;
        int authorId = author != null && author.getId() != null ? author.getId().intValue() : (userId != null ? userId : 1);
        String authorEmail = author != null && author.getEmail() != null ? author.getEmail() : "example@qq.com";
        String authorName = resolveDisplayName(author);

        KeyHolder keyHolder = new GeneratedKeyHolder();
        final String finalSlug = slug;
        final String finalTitle = title;
        final String finalSubtitle = subtitle;
        final String finalCategory = category;
        final String finalCoverUrl = coverUrl;
        final String finalDescription = description;
        final String finalAuthorEmail = authorEmail;
        final String finalAuthorName = authorName;

        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO video_courses (slug, title, subtitle, category, cover_url, description, sort_order, is_published, author_id, author_email, author_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, finalSlug);
            ps.setString(2, finalTitle);
            ps.setString(3, finalSubtitle);
            ps.setString(4, finalCategory);
            ps.setString(5, finalCoverUrl);
            ps.setString(6, finalDescription);
            ps.setInt(7, sortOrder);
            ps.setInt(8, isPublished);
            ps.setInt(9, authorId);
            ps.setString(10, finalAuthorEmail);
            ps.setString(11, finalAuthorName);
            return ps;
        }, keyHolder);

        long courseId = Objects.requireNonNull(keyHolder.getKey()).longValue();
        int importedCount = 0;

        Object explicitLessons = body.get("lessons");
        if (explicitLessons instanceof List<?> list && !list.isEmpty()) {
            importedCount = insertLessonObjects(courseId, list, defaultLinkedPath);
        } else if (!parsedLessons.isEmpty()) {
            importedCount = insertParsedLessons(courseId, parsedLessons, defaultLinkedPath);
        }

        if (adminStatsController != null) {
            adminStatsController.recordAuditLog("SUCCESS", "新建视频课程《" + title + "》(" + importedCount + " 讲)");
        }

        Map<String, Object> created = new LinkedHashMap<>();
        created.put("id", courseId);
        created.put("slug", slug);
        created.put("title", title);
        created.put("importedLessons", importedCount);
        created.put("lessons", queryCourseLessons(courseId));
        return ApiResponse.success(created);
    }

    @PutMapping("/api/admin/video-courses/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER')")
    public ApiResponse<Map<String, Object>> updateCourse(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        Map<String, Object> existing = findCourseByIdOrThrow(id);
        String title = defaultIfBlank(trimToEmpty(body.get("title")), String.valueOf(existing.get("title")));
        String subtitle = body.containsKey("subtitle") ? trimToEmpty(body.get("subtitle")) : trimToEmpty(existing.get("subtitle"));
        String category = body.containsKey("category")
                ? defaultIfBlank(trimToEmpty(body.get("category")), "计算机")
                : trimToEmpty(existing.get("category"));
        String coverUrl = body.containsKey("coverUrl")
                ? normalizeHttpsUrl(trimToEmpty(body.get("coverUrl")))
                : trimToEmpty(existing.get("coverUrl"));
        String description = body.containsKey("description")
                ? trimToEmpty(body.get("description"))
                : trimToEmpty(existing.get("description"));
        int sortOrder = body.containsKey("sortOrder")
                ? parseInt(body.get("sortOrder"), 10)
                : parseInt(existing.get("sortOrder"), 10);
        int isPublished = body.containsKey("isPublished")
                ? (parseBooleanFlag(body.get("isPublished"), true) ? 1 : 0)
                : (parseBooleanFlag(existing.get("isPublished"), true) ? 1 : 0);

        jdbcTemplate.update(
                "UPDATE video_courses SET title = ?, subtitle = ?, category = ?, cover_url = ?, description = ?, sort_order = ?, is_published = ? WHERE id = ?",
                title, subtitle, category, coverUrl, description, sortOrder, isPublished, id
        );

        if (adminStatsController != null) {
            adminStatsController.recordAuditLog("INFO", "更新视频课程 #" + id + "《" + title + "》");
        }

        Map<String, Object> updated = findCourseByIdOrThrow(id);
        updated.put("lessons", queryCourseLessons(id));
        return ApiResponse.success(updated);
    }

    @DeleteMapping("/api/admin/video-courses/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER')")
    @org.springframework.transaction.annotation.Transactional(rollbackFor = Exception.class)
    public ApiResponse<Void> deleteCourse(@PathVariable Long id) {
        Map<String, Object> existing = findCourseByIdOrThrow(id);
        jdbcTemplate.update("DELETE FROM video_lessons WHERE course_id = ?", id);
        if (jdbcTemplate.update("DELETE FROM video_courses WHERE id = ?", id) != 1) {
            throw new IllegalStateException("课程已变更，请刷新列表");
        }
        if (adminStatsController != null) {
            adminStatsController.recordAuditLog("WARN", "删除视频课程 #" + id + "《" + existing.get("title") + "》");
        }
        return ApiResponse.success(null);
    }

    @PostMapping("/api/admin/video-courses/{courseId}/lessons")
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER')")
    @org.springframework.transaction.annotation.Transactional(rollbackFor = Exception.class)
    public ApiResponse<Map<String, Object>> addSingleLesson(
            @PathVariable Long courseId,
            @RequestBody Map<String, Object> body) {
        Map<String, Object> course = findCourseByIdOrThrow(courseId);
        Map<String, Object> normalized = normalizeLessonPayload(courseId, body, "");
        long lessonId = insertSingleNormalizedLesson(courseId, normalized);
        maybeBackfillCourseCover(courseId, course, trimToEmpty(normalized.get("coverUrl")));

        if (adminStatsController != null) {
            adminStatsController.recordAuditLog("SUCCESS", "视频课程《" + course.get("title") + "》新增课时：" + normalized.get("title"));
        }
        return ApiResponse.success(queryLessonById(lessonId));
    }

    @PostMapping("/api/admin/video-courses/{courseId}/lessons/batch")
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER')")
    @org.springframework.transaction.annotation.Transactional(rollbackFor = Exception.class)
    public ApiResponse<Map<String, Object>> batchAddLessons(
            @PathVariable Long courseId,
            @RequestBody Map<String, Object> body) {
        Map<String, Object> course = findCourseByIdOrThrow(courseId);
        String defaultLinkedPath = trimToEmpty(body.get("defaultLinkedPath"));
        int insertedCount = 0;

        Object listObj = body.get("lessons");
        if (listObj instanceof List<?> list && !list.isEmpty()) {
            insertedCount = insertLessonObjects(courseId, list, defaultLinkedPath);
        } else {
            String rawText = trimToEmpty(body.get("rawText"));
            List<Map<String, Object>> parsed = parseBatchInput(rawText);
            if (parsed.isEmpty()) {
                throw new IllegalArgumentException("未在粘贴内容中识别到有效的 B 站 BV 视频链接");
            }
            insertedCount = insertParsedLessons(courseId, parsed, defaultLinkedPath);
        }

        List<Map<String, Object>> allLessons = queryCourseLessons(courseId);
        if (!allLessons.isEmpty()) {
            String firstCover = trimToEmpty(allLessons.get(0).get("coverUrl"));
            maybeBackfillCourseCover(courseId, course, firstCover);
        }

        if (adminStatsController != null) {
            adminStatsController.recordAuditLog("SUCCESS", "视频课程《" + course.get("title") + "》批量导入 " + insertedCount + " 个课时");
        }

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("insertedCount", insertedCount);
        resp.put("lessons", allLessons);
        return ApiResponse.success(resp);
    }

    @PutMapping("/api/admin/video-courses/lessons/{lessonId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER')")
    @org.springframework.transaction.annotation.Transactional(rollbackFor = Exception.class)
    public ApiResponse<Map<String, Object>> updateLesson(
            @PathVariable Long lessonId,
            @RequestBody Map<String, Object> body) {
        Map<String, Object> existing = queryLessonById(lessonId);
        if (existing == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "未找到对应的视频课时");
        }

        String rawText = trimToEmpty(body.get("rawText"));
        Map<String, Object> parsed = rawText.isEmpty() ? Collections.emptyMap() : parseShareLine(rawText);

        String sourceUrl = defaultIfBlank(
                trimToEmpty(body.get("sourceUrl")),
                defaultIfBlank(trimToEmpty(parsed.get("sourceUrl")), trimToEmpty(existing.get("sourceUrl")))
        );
        String bvid = defaultIfBlank(
                extractBvid(trimToEmpty(body.get("bvid"))),
                defaultIfBlank(trimToEmpty(parsed.get("bvid")), defaultIfBlank(extractBvid(sourceUrl), trimToEmpty(existing.get("bvid"))))
        );
        if (bvid.isEmpty()) {
            throw new IllegalArgumentException("必须提供有效的 B 站 BV 号或视频链接");
        }

        int pageNum = body.containsKey("pageNum")
                ? Math.max(1, parseInt(body.get("pageNum"), 1))
                : (!parsed.isEmpty() ? Math.max(1, parseInt(parsed.get("pageNum"), 1)) : Math.max(1, parseInt(existing.get("pageNum"), 1)));
        int lessonOrder = body.containsKey("lessonOrder")
                ? Math.max(1, parseInt(body.get("lessonOrder"), 1))
                : parseInt(existing.get("lessonOrder"), 1);
        String title = body.containsKey("title")
                ? defaultIfBlank(trimToEmpty(body.get("title")), trimToEmpty(existing.get("title")))
                : trimToEmpty(existing.get("title"));
        String rawTitle = body.containsKey("rawTitle")
                ? trimToEmpty(body.get("rawTitle"))
                : defaultIfBlank(trimToEmpty(parsed.get("rawTitle")), trimToEmpty(existing.get("rawTitle")));
        String coverUrl = body.containsKey("coverUrl")
                ? normalizeHttpsUrl(trimToEmpty(body.get("coverUrl")))
                : trimToEmpty(existing.get("coverUrl"));
        String durationText = body.containsKey("durationText")
                ? trimToEmpty(body.get("durationText"))
                : trimToEmpty(existing.get("durationText"));
        String linkedPath = body.containsKey("linkedPath")
                ? trimToEmpty(body.get("linkedPath"))
                : trimToEmpty(existing.get("linkedPath"));
        String summary = body.containsKey("summary")
                ? trimToEmpty(body.get("summary"))
                : trimToEmpty(existing.get("summary"));

        jdbcTemplate.update(
                "UPDATE video_lessons SET lesson_order = ?, title = ?, raw_title = ?, bvid = ?, page_num = ?, source_url = ?, cover_url = ?, duration_text = ?, linked_path = ?, summary = ? WHERE id = ?",
                lessonOrder, title, rawTitle, bvid, pageNum,
                sourceUrl.isEmpty() ? "https://www.bilibili.com/video/" + bvid : sourceUrl,
                coverUrl, durationText, linkedPath, summary, lessonId
        );

        return ApiResponse.success(queryLessonById(lessonId));
    }

    @DeleteMapping("/api/admin/video-courses/lessons/{lessonId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER')")
    @org.springframework.transaction.annotation.Transactional(rollbackFor = Exception.class)
    public ApiResponse<Void> deleteLesson(@PathVariable Long lessonId) {
        Map<String, Object> existing = queryLessonById(lessonId);
        if (existing == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "未找到对应的视频课时");
        }
        jdbcTemplate.update("DELETE FROM video_lessons WHERE id = ?", lessonId);
        if (adminStatsController != null) {
            adminStatsController.recordAuditLog("WARN", "删除视频课时 #" + lessonId + " (" + existing.get("title") + ")");
        }
        return ApiResponse.success(null);
    }

    /**
     * 解析粘贴的 B 站分享文案 / 链接，并尽力拉取公开封面与时长元数据（如机房风控拦截则优雅降级仅返回本地解析结果）
     */
    @PostMapping("/api/admin/video-courses/resolve-bilibili")
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER')")
    public ApiResponse<Map<String, Object>> resolveBilibili(@RequestBody Map<String, Object> body) {
        String rawText = defaultIfBlank(trimToEmpty(body.get("rawText")), trimToEmpty(body.get("bvid")));
        if (rawText.isEmpty()) {
            throw new IllegalArgumentException("请输入 B 站分享文案或视频链接");
        }
        Map<String, Object> parsed = new LinkedHashMap<>(parseShareLine(rawText));
        String bvid = trimToEmpty(parsed.get("bvid"));
        if (bvid.isEmpty()) {
            throw new IllegalArgumentException("未能从输入中识别出合法的 BV 号");
        }

        boolean fetchedRemote = false;
        try {
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.bilibili.com/x/web-interface/view?bvid=" + bvid))
                    .timeout(Duration.ofSeconds(3))
                    .header("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")
                    .header("Referer", "https://www.bilibili.com/")
                    .GET()
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() == 200 && resp.body() != null && resp.body().trim().startsWith("{")) {
                JsonNode root = objectMapper.readTree(resp.body());
                if (root.path("code").asInt(-1) == 0 && root.has("data")) {
                    JsonNode data = root.get("data");
                    fetchedRemote = true;
                    String remoteTitle = data.path("title").asText("");
                    String remotePic = normalizeHttpsUrl(data.path("pic").asText(""));
                    int durSec = data.path("duration").asInt(0);
                    if (!remotePic.isEmpty()) {
                        parsed.put("coverUrl", remotePic);
                    }
                    if (durSec > 0) {
                        parsed.put("durationText", formatSecondsToMmSs(durSec));
                    }
                    if (trimToEmpty(parsed.get("rawTitle")).isEmpty() && !remoteTitle.isEmpty()) {
                        Map<String, Object> titleParts = splitStructuredTitle(remoteTitle);
                        parsed.put("rawTitle", remoteTitle);
                        parsed.put("courseName", titleParts.get("courseName"));
                        if (parseInt(parsed.get("lessonOrder"), 0) == 0 && parseInt(titleParts.get("lessonOrder"), 0) > 0) {
                            parsed.put("lessonOrder", titleParts.get("lessonOrder"));
                        }
                        if (trimToEmpty(parsed.get("title")).isEmpty()) {
                            parsed.put("title", titleParts.get("title"));
                        }
                    }
                }
            }
        } catch (Exception e) {
            log.debug("B站元数据拉取降级 ({}): {}", bvid, e.getMessage());
        }

        parsed.put("fetchedRemote", fetchedRemote);
        return ApiResponse.success(parsed);
    }

    // ==================== 内部解析与查询辅助 ====================

    private Map<String, Object> findCourseByIdOrThrow(Long id) {
        List<Map<String, Object>> found = jdbcTemplate.queryForList(
                "SELECT id, slug, title, subtitle, category, cover_url AS coverUrl, description, sort_order AS sortOrder, " +
                        "is_published AS isPublished, author_id AS authorId, author_email AS authorEmail, author_name AS authorName, " +
                        "created_at AS createdAt, updated_at AS updatedAt FROM video_courses WHERE id = ? LIMIT 1 FOR UPDATE",
                id
        );
        if (found.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "未找到对应的视频课程");
        }
        return new LinkedHashMap<>(found.get(0));
    }

    private List<Map<String, Object>> queryCourseLessons(long courseId) {
        return jdbcTemplate.queryForList(
                "SELECT id, course_id AS courseId, lesson_order AS lessonOrder, title, raw_title AS rawTitle, " +
                        "source_type AS sourceType, bvid, page_num AS pageNum, source_url AS sourceUrl, " +
                        "cover_url AS coverUrl, duration_text AS durationText, linked_path AS linkedPath, summary, " +
                        "created_at AS createdAt, updated_at AS updatedAt " +
                        "FROM video_lessons WHERE course_id = ? ORDER BY lesson_order ASC, id ASC",
                courseId
        );
    }

    private Map<String, Object> queryLessonById(long lessonId) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT id, course_id AS courseId, lesson_order AS lessonOrder, title, raw_title AS rawTitle, " +
                        "source_type AS sourceType, bvid, page_num AS pageNum, source_url AS sourceUrl, " +
                        "cover_url AS coverUrl, duration_text AS durationText, linked_path AS linkedPath, summary, " +
                        "created_at AS createdAt, updated_at AS updatedAt " +
                        "FROM video_lessons WHERE id = ? LIMIT 1",
                lessonId
        );
        return rows.isEmpty() ? null : new LinkedHashMap<>(rows.get(0));
    }

    private void attachLessonSummaries(List<Map<String, Object>> courses, boolean includeAllLessons) {
        if (courses.isEmpty()) return;
        Map<Long, List<Map<String, Object>>> grouped = new HashMap<>();
        Map<Long, Integer> counts = new HashMap<>();
        Map<Long, Long> durations = new HashMap<>();
        // 排名窗口仅携带窄列，公开列表只对每门课程前三节回表。
        for (int offset = 0; offset < courses.size(); offset += 500) {
            Object[] ids = courses.subList(offset, Math.min(offset + 500, courses.size()))
                    .stream().map(c -> c.get("id")).toArray();
            String marks = String.join(",", Collections.nCopies(ids.length, "?"));
            String preview = """
                    WITH ranked AS (
                        SELECT id AS lesson_id,
                            ROW_NUMBER() OVER (PARTITION BY course_id ORDER BY lesson_order,id) AS position_no,
                            COUNT(*) OVER (PARTITION BY course_id) AS lesson_count,
                            SUM(CASE WHEN TRIM(duration_text) REGEXP '^[0-9]{1,3}:[0-9]{2}(:[0-9]{2})?$'
                                THEN CAST(SUBSTRING_INDEX(TRIM(duration_text),':',1) AS UNSIGNED)
                                    * IF(TRIM(duration_text) LIKE '%:%:%',3600,60)
                                    + IF(TRIM(duration_text) LIKE '%:%:%',
                                        CAST(SUBSTRING_INDEX(SUBSTRING_INDEX(TRIM(duration_text),':',2),':',-1) AS UNSIGNED)*60,0)
                                    + CAST(SUBSTRING_INDEX(TRIM(duration_text),':',-1) AS UNSIGNED)
                                ELSE 0 END) OVER (PARTITION BY course_id) AS duration_seconds
                        FROM video_lessons WHERE course_id IN (%s)
                    )
                    SELECT id, course_id AS courseId, lesson_order AS lessonOrder, title, raw_title AS rawTitle,
                           source_type AS sourceType, bvid, page_num AS pageNum, source_url AS sourceUrl,
                           cover_url AS coverUrl, duration_text AS durationText, linked_path AS linkedPath,
                           summary, created_at AS createdAt, updated_at AS updatedAt, lesson_count, duration_seconds
                    FROM ranked JOIN video_lessons ON id=lesson_id WHERE position_no<=3
                    ORDER BY course_id, lesson_order, id
                    """.replace("%s", marks);
            var rows = jdbcTemplate.queryForList(includeAllLessons ? """
                    SELECT id, course_id AS courseId, lesson_order AS lessonOrder, title, raw_title AS rawTitle,
                           source_type AS sourceType, bvid, page_num AS pageNum, source_url AS sourceUrl,
                           cover_url AS coverUrl, duration_text AS durationText, linked_path AS linkedPath,
                           summary, created_at AS createdAt, updated_at AS updatedAt
                    FROM video_lessons WHERE course_id IN (
                    """ + marks + ") ORDER BY course_id, lesson_order, id" : preview, ids);
            for (var lesson : rows) {
                long id = ((Number) lesson.get("courseId")).longValue();
                if (!includeAllLessons) {
                    counts.put(id, ((Number) lesson.remove("lesson_count")).intValue());
                    durations.put(id, ((Number) lesson.remove("duration_seconds")).longValue());
                }
                grouped.computeIfAbsent(id, key -> new ArrayList<>()).add(lesson);
            }
        }
        for (Map<String, Object> course : courses) {
            long courseId = ((Number) course.get("id")).longValue();
            List<Map<String, Object>> lessons = grouped.getOrDefault(courseId, List.of());
            course.put("lessonCount", counts.getOrDefault(courseId, lessons.size()));
            long seconds = durations.getOrDefault(courseId, 0L);
            course.put("totalDurationText", includeAllLessons ? formatTotalDuration(lessons)
                    : seconds > 0 ? formatSecondsToMmSs(seconds) : "");
            if (trimToEmpty(course.get("coverUrl")).isEmpty() && !lessons.isEmpty()) {
                course.put("coverUrl", trimToEmpty(lessons.get(0).get("coverUrl")));
            }
            if (includeAllLessons) {
                course.put("lessons", lessons);
            } else {
                course.put("previewLessons", lessons.subList(0, Math.min(3, lessons.size())));
            }
        }
    }

    private void maybeBackfillCourseCover(long courseId, Map<String, Object> course, String candidateCover) {
        if (candidateCover == null || candidateCover.isBlank()) return;
        if (trimToEmpty(course.get("coverUrl")).isEmpty()) {
            jdbcTemplate.update("UPDATE video_courses SET cover_url = ? WHERE id = ?", candidateCover, courseId);
        }
    }

    private int insertLessonObjects(long courseId, List<?> list, String defaultLinkedPath) {
        int nextOrder = nextLessonOrder(courseId);
        int count = 0;
        for (Object item : list) {
            if (!(item instanceof Map<?, ?> rawMap)) continue;
            Map<String, Object> map = new LinkedHashMap<>();
            rawMap.forEach((k, v) -> map.put(String.valueOf(k), v));
            if (!map.containsKey("lessonOrder") || parseInt(map.get("lessonOrder"), 0) <= 0) {
                map.put("lessonOrder", nextOrder + count);
            }
            Map<String, Object> norm = normalizeLessonPayload(courseId, map, defaultLinkedPath);
            insertSingleNormalizedLesson(courseId, norm);
            count++;
        }
        return count;
    }

    private int insertParsedLessons(long courseId, List<Map<String, Object>> parsedList, String defaultLinkedPath) {
        int nextOrder = nextLessonOrder(courseId);
        int count = 0;
        for (Map<String, Object> parsed : parsedList) {
            Map<String, Object> copy = new LinkedHashMap<>(parsed);
            if (parseInt(copy.get("lessonOrder"), 0) <= 0) {
                copy.put("lessonOrder", nextOrder + count);
            }
            if (trimToEmpty(copy.get("linkedPath")).isEmpty() && !defaultLinkedPath.isEmpty()) {
                copy.put("linkedPath", defaultLinkedPath);
            }
            if (trimToEmpty(copy.get("title")).isEmpty()) {
                copy.put("title", "第 " + copy.get("lessonOrder") + " 讲");
            }
            insertSingleNormalizedLesson(courseId, copy);
            count++;
        }
        return count;
    }

    private Map<String, Object> normalizeLessonPayload(long courseId, Map<String, Object> body, String defaultLinkedPath) {
        String rawText = trimToEmpty(body.get("rawText"));
        Map<String, Object> parsed = rawText.isEmpty() ? Collections.emptyMap() : parseShareLine(rawText);

        String sourceUrl = defaultIfBlank(trimToEmpty(body.get("sourceUrl")), trimToEmpty(parsed.get("sourceUrl")));
        String bvid = defaultIfBlank(
                extractBvid(trimToEmpty(body.get("bvid"))),
                defaultIfBlank(trimToEmpty(parsed.get("bvid")), extractBvid(sourceUrl))
        );
        if (bvid.isEmpty()) {
            throw new IllegalArgumentException("未能识别有效的 B 站 BV 号");
        }
        int pageNum = body.containsKey("pageNum")
                ? Math.max(1, parseInt(body.get("pageNum"), 1))
                : Math.max(1, parseInt(parsed.get("pageNum"), extractPageNum(sourceUrl)));
        int lessonOrder = body.containsKey("lessonOrder") && parseInt(body.get("lessonOrder"), 0) > 0
                ? parseInt(body.get("lessonOrder"), 1)
                : (parseInt(parsed.get("lessonOrder"), 0) > 0 ? parseInt(parsed.get("lessonOrder"), 1) : nextLessonOrder(courseId));

        String rawTitle = defaultIfBlank(trimToEmpty(body.get("rawTitle")), trimToEmpty(parsed.get("rawTitle")));
        String title = defaultIfBlank(trimToEmpty(body.get("title")), trimToEmpty(parsed.get("title")));
        if (title.isEmpty() && !rawTitle.isEmpty()) {
            title = trimToEmpty(splitStructuredTitle(rawTitle).get("title"));
        }
        if (title.isEmpty()) {
            title = "第 " + lessonOrder + " 讲";
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("lessonOrder", lessonOrder);
        out.put("title", title);
        out.put("rawTitle", defaultIfBlank(rawTitle, title));
        out.put("bvid", bvid);
        out.put("pageNum", pageNum);
        out.put("sourceUrl", sourceUrl.isEmpty() ? "https://www.bilibili.com/video/" + bvid : sourceUrl);
        out.put("coverUrl", normalizeHttpsUrl(defaultIfBlank(trimToEmpty(body.get("coverUrl")), trimToEmpty(parsed.get("coverUrl")))));
        out.put("durationText", defaultIfBlank(trimToEmpty(body.get("durationText")), trimToEmpty(parsed.get("durationText"))));
        out.put("linkedPath", defaultIfBlank(trimToEmpty(body.get("linkedPath")), defaultLinkedPath));
        out.put("summary", trimToEmpty(body.get("summary")));
        return out;
    }

    private long insertSingleNormalizedLesson(long courseId, Map<String, Object> norm) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO video_lessons (course_id, lesson_order, title, raw_title, source_type, bvid, page_num, source_url, cover_url, duration_text, linked_path, summary) VALUES (?, ?, ?, ?, 'bilibili', ?, ?, ?, ?, ?, ?, ?)",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setLong(1, courseId);
            ps.setInt(2, Math.max(1, parseInt(norm.get("lessonOrder"), 1)));
            ps.setString(3, trimToEmpty(norm.get("title")));
            ps.setString(4, trimToEmpty(norm.get("rawTitle")));
            ps.setString(5, trimToEmpty(norm.get("bvid")));
            ps.setInt(6, Math.max(1, parseInt(norm.get("pageNum"), 1)));
            ps.setString(7, trimToEmpty(norm.get("sourceUrl")));
            ps.setString(8, normalizeHttpsUrl(trimToEmpty(norm.get("coverUrl"))));
            ps.setString(9, trimToEmpty(norm.get("durationText")));
            ps.setString(10, trimToEmpty(norm.get("linkedPath")));
            ps.setString(11, trimToEmpty(norm.get("summary")));
            return ps;
        }, keyHolder);
        return Objects.requireNonNull(keyHolder.getKey()).longValue();
    }

    private int nextLessonOrder(long courseId) {
        try {
            Integer maxOrder = jdbcTemplate.queryForObject(
                    "SELECT COALESCE(MAX(lesson_order), 0) FROM video_lessons WHERE course_id = ?",
                    Integer.class,
                    courseId
            );
            return (maxOrder != null ? maxOrder : 0) + 1;
        } catch (Exception ignored) {
            return 1;
        }
    }

    private List<Map<String, Object>> parseBatchInput(String rawText) {
        if (rawText == null || rawText.isBlank()) return Collections.emptyList();
        List<Map<String, Object>> results = new ArrayList<>();
        String[] lines = rawText.split("\\r?\\n");
        int seq = 1;
        for (String line : lines) {
            String trimmed = line.trim();
            if (trimmed.isEmpty()) continue;
            Map<String, Object> parsed = parseShareLine(trimmed);
            if (!trimToEmpty(parsed.get("bvid")).isEmpty()) {
                if (parseInt(parsed.get("lessonOrder"), 0) <= 0) {
                    parsed.put("lessonOrder", seq);
                }
                if (trimToEmpty(parsed.get("title")).isEmpty()) {
                    parsed.put("title", "第 " + parsed.get("lessonOrder") + " 讲");
                }
                results.add(parsed);
                seq++;
            }
        }
        results.sort(Comparator.comparingInt(m -> parseInt(m.get("lessonOrder"), 9999)));
        return results;
    }

    private Map<String, Object> parseShareLine(String rawLine) {
        String bvid = extractBvid(rawLine);
        int pageNum = extractPageNum(rawLine);
        String sourceUrl = bvid.isEmpty() ? "" : ("https://www.bilibili.com/video/" + bvid + (pageNum > 1 ? "?p=" + pageNum : ""));

        String rawTitle = "";
        Matcher bracketMatcher = BRACKET_TITLE_PATTERN.matcher(rawLine);
        if (bracketMatcher.find()) {
            rawTitle = bracketMatcher.group(1).trim();
        } else {
            String withoutUrl = rawLine.replaceAll("https?://\\S+", "").trim();
            if (!withoutUrl.isEmpty() && !withoutUrl.equals(bvid)) {
                rawTitle = withoutUrl;
            }
        }

        Map<String, Object> split = splitStructuredTitle(rawTitle);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("bvid", bvid);
        out.put("pageNum", pageNum);
        out.put("sourceUrl", sourceUrl);
        out.put("rawTitle", rawTitle);
        out.put("courseName", split.get("courseName"));
        out.put("lessonOrder", split.get("lessonOrder"));
        out.put("title", split.get("title"));
        out.put("coverUrl", "");
        out.put("durationText", "");
        return out;
    }

    private Map<String, Object> splitStructuredTitle(String rawTitle) {
        Map<String, Object> res = new LinkedHashMap<>();
        if (rawTitle == null || rawTitle.isBlank()) {
            res.put("courseName", "");
            res.put("lessonOrder", 0);
            res.put("title", "");
            return res;
        }
        String cleaned = rawTitle.trim();
        Matcher m = COURSE_INDEX_TITLE_PATTERN.matcher(cleaned);
        if (m.matches()) {
            res.put("courseName", m.group(1).trim());
            res.put("lessonOrder", parseInt(m.group(2), 0));
            String chapterTitle = m.group(3) != null ? m.group(3).trim() : "";
            res.put("title", chapterTitle.isEmpty() ? cleaned : chapterTitle);
            return res;
        }
        res.put("courseName", "");
        res.put("lessonOrder", 0);
        res.put("title", cleaned);
        return res;
    }

    private String extractBvid(String text) {
        if (text == null || text.isBlank()) return "";
        Matcher m = BVID_PATTERN.matcher(text);
        return m.find() ? m.group(1) : "";
    }

    private int extractPageNum(String text) {
        if (text == null || text.isBlank()) return 1;
        Matcher m = PAGE_PATTERN.matcher(text);
        if (m.find()) {
            return Math.max(1, parseInt(m.group(1), 1));
        }
        return 1;
    }

    private String ensureUniqueSlug(String baseSlug) {
        String candidate = defaultIfBlank(baseSlug, "video-course");
        int suffix = 1;
        while (true) {
            Integer count = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM video_courses WHERE slug = ?",
                    Integer.class,
                    candidate
            );
            if (count == null || count == 0) {
                return candidate;
            }
            suffix++;
            candidate = baseSlug + "-" + suffix;
        }
    }

    private String slugify(String raw) {
        if (raw == null || raw.isBlank()) return "video-course";
        String lower = raw.trim().toLowerCase(Locale.ROOT);
        if (lower.equals("数据结构")) return "data-structures";
        if (lower.equals("操作系统")) return "operating-systems";
        if (lower.equals("计算机网络")) return "computer-networks";
        if (lower.equals("算法")) return "algorithms";
        String ascii = lower.replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
        if (!ascii.isEmpty()) return ascii;
        return "course-" + Integer.toUnsignedString(raw.hashCode(), 36);
    }

    private String normalizeHttpsUrl(String url) {
        if (url == null || url.isBlank()) return "";
        String trimmed = url.trim();
        if (trimmed.startsWith("http://")) {
            return "https://" + trimmed.substring("http://".length());
        }
        if (trimmed.startsWith("//")) {
            return "https:" + trimmed;
        }
        return trimmed;
    }

    private String formatTotalDuration(List<Map<String, Object>> lessons) {
        long totalSeconds = 0;
        for (Map<String, Object> l : lessons) {
            String d = trimToEmpty(l.get("durationText"));
            Matcher m = DURATION_PATTERN.matcher(d);
            if (m.matches()) {
                int p1 = parseInt(m.group(1), 0);
                int p2 = parseInt(m.group(2), 0);
                String p3 = m.group(3);
                if (p3 != null) {
                    totalSeconds += p1 * 3600 + p2 * 60 + parseInt(p3, 0);
                } else {
                    totalSeconds += p1 * 60 + p2;
                }
            }
        }
        if (totalSeconds <= 0) return "";
        return formatSecondsToMmSs(totalSeconds);
    }

    private String formatSecondsToMmSs(long totalSeconds) {
        long hrs = totalSeconds / 3600;
        long mins = (totalSeconds % 3600) / 60;
        long secs = totalSeconds % 60;
        if (hrs > 0) {
            return String.format("%d:%02d:%02d", hrs, mins, secs);
        }
        return String.format("%02d:%02d", mins, secs);
    }

    private String resolveDisplayName(User user) {
        if (user == null) return "CEO";
        if (user.getNickname() != null && !user.getNickname().isBlank()) return user.getNickname();
        if (user.getUsername() != null && !user.getUsername().isBlank()) return user.getUsername();
        return "CEO";
    }

    private String trimToEmpty(Object val) {
        return val == null ? "" : String.valueOf(val).trim();
    }

    private String defaultIfBlank(String val, String fallback) {
        return (val == null || val.isBlank()) ? fallback : val;
    }

    private int parseInt(Object val, int fallback) {
        if (val == null) return fallback;
        if (val instanceof Number n) return n.intValue();
        try {
            return Integer.parseInt(String.valueOf(val).trim());
        } catch (NumberFormatException ignored) {
            return fallback;
        }
    }

    private boolean parseBooleanFlag(Object val, boolean fallback) {
        if (val == null) return fallback;
        if (val instanceof Boolean b) return b;
        if (val instanceof Number n) return n.intValue() != 0;
        String s = String.valueOf(val).trim().toLowerCase(Locale.ROOT);
        return "true".equals(s) || "1".equals(s) || "yes".equals(s);
    }
}
