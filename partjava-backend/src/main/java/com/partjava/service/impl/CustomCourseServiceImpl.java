package com.partjava.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.partjava.entity.CustomCourse;
import com.partjava.entity.CustomCourseCategory;
import com.partjava.entity.CustomCourseChapter;
import com.partjava.entity.User;
import com.partjava.repository.CustomCourseCategoryMapper;
import com.partjava.repository.CustomCourseChapterMapper;
import com.partjava.repository.CustomCourseMapper;
import com.partjava.repository.UserMapper;
import com.partjava.service.CustomCourseService;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class CustomCourseServiceImpl implements CustomCourseService {

    private static final String DEFAULT_SPREADS_JSON =
            "[{\"label\":\"课程导学\",\"leftMarkdown\":\"## 本节导学\\n\\n欢迎学习本节新课程！你可以在**课程创作工坊**随时使用 Markdown 编辑左右两页讲义内容。\\n\\n> 本页面完全由视觉工作台生成，无需编写 TSX 代码即可享受双页翻书与 AI 伴学体验。\",\"rightMarkdown\":\"### 核心要点\\n\\n- 支持标题、列表、表格、LaTeX 公式\\n- 支持多语言代码块自动高亮与复制\\n- 右侧 AI 助手可直接读取本页知识点\\n\\n```python\\nprint(\\\"Hello, Unolgy Custom Course!\\\")\\n```\"}]";

    private static final Set<String> VALID_THEMES = Set.of("computer", "ai", "software", "security", "rose", "cyan");
    private static final Set<String> BUILTIN_CATEGORIES = Set.of("计算机", "人工智能", "软件工程", "网络安全");
    private static final Set<String> RESERVED_SLUGS = Set.of("categories", "manage", "new");
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private volatile boolean requestIdsReady;
    private final CustomCourseMapper courseMapper;
    private final CustomCourseChapterMapper chapterMapper;
    private final CustomCourseCategoryMapper categoryMapper;
    private final UserMapper userMapper;

    public CustomCourseServiceImpl(
            CustomCourseMapper courseMapper,
            CustomCourseChapterMapper chapterMapper,
            CustomCourseCategoryMapper categoryMapper,
            UserMapper userMapper) {
        this.courseMapper = courseMapper;
        this.chapterMapper = chapterMapper;
        this.categoryMapper = categoryMapper;
        this.userMapper = userMapper;
    }

    @Override
    public List<Map<String, Object>> listCategories() {
        List<CustomCourseCategory> list = categoryMapper.selectList(
                new LambdaQueryWrapper<CustomCourseCategory>()
                        .orderByAsc(CustomCourseCategory::getSortOrder)
                        .orderByAsc(CustomCourseCategory::getId)
        );
        if (list == null || list.isEmpty()) return List.of();
        return list.stream().map(this::toCategoryMap).toList();
    }

    @Override
    public Map<String, Object> createCategory(Integer userId, Map<String, Object> payload) {
        if (userId == null) {
            throw new AccessDeniedException("请登录后再添加新学科");
        }
        String name = str(payload.get("name"));
        if (name.isEmpty()) {
            throw new IllegalArgumentException("学科名称不能为空");
        }
        if (name.length() > 40) {
            throw new IllegalArgumentException("学科名称不能超过 40 个字符");
        }
        if (BUILTIN_CATEGORIES.contains(name)) {
            throw new IllegalArgumentException("「" + name + "」已是系统内置默认学科");
        }
        Long existingCount = categoryMapper.selectCount(
                new LambdaQueryWrapper<CustomCourseCategory>().eq(CustomCourseCategory::getName, name)
        );
        if (existingCount != null && existingCount > 0) {
            throw new IllegalArgumentException("学科「" + name + "」已存在，请直接选用");
        }

        String themeKey = str(payload.get("themeKey"));
        if (!VALID_THEMES.contains(themeKey)) themeKey = "cyan";

        String icon = str(payload.get("icon"));
        if (icon.isEmpty()) icon = "📚";
        icon = truncateCodePoints(icon, 16, 32);

        String description = str(payload.get("description"));
        if (description.length() > 255) {
            throw new IllegalArgumentException("学科简介不能超过 255 个字符");
        }
        int sortOrder = parseIntOr(payload.get("sortOrder"), 10, 1, 999);

        CustomCourseCategory cat = CustomCourseCategory.builder()
                .name(name)
                .themeKey(themeKey)
                .icon(icon)
                .description(description)
                .sortOrder(sortOrder)
                .authorId(userId)
                .build();
        try {
            categoryMapper.insert(cat);
        } catch (DuplicateKeyException e) {
            throw new IllegalArgumentException("学科「" + name + "」已存在，请直接选用");
        }
        return toCategoryMap(cat);
    }

    @Override
    public void deleteCategory(Long categoryId, Integer userId, boolean isAdmin) {
        if (userId == null) {
            throw new AccessDeniedException("请登录后再操作学科");
        }
        CustomCourseCategory cat = categoryMapper.selectById(categoryId);
        if (cat == null) {
            throw new IllegalArgumentException("学科不存在");
        }
        if (!isAdmin && !Objects.equals(cat.getAuthorId(), userId)) {
            throw new AccessDeniedException("无权删除他人创建的学科");
        }
        Long courseCount = courseMapper.selectCount(
                new LambdaQueryWrapper<CustomCourse>().eq(CustomCourse::getCategory, cat.getName())
        );
        if (courseCount != null && courseCount > 0) {
            throw new IllegalArgumentException("该学科下仍有课程，请先迁移或删除对应课程");
        }
        categoryMapper.deleteById(categoryId);
    }

    private void ensureCustomCategoryRegistered(String category, String themeKey, Integer userId) {
        if (category == null || category.isBlank() || BUILTIN_CATEGORIES.contains(category)) {
            return;
        }
        Long count = categoryMapper.selectCount(
                new LambdaQueryWrapper<CustomCourseCategory>().eq(CustomCourseCategory::getName, category)
        );
        if (count == null || count == 0) {
            CustomCourseCategory cat = CustomCourseCategory.builder()
                    .name(category)
                    .themeKey(VALID_THEMES.contains(themeKey) ? themeKey : "cyan")
                    .icon("📚")
                    .description("")
                    .sortOrder(10)
                    .authorId(userId != null ? userId : 1)
                    .build();
            try {
                categoryMapper.insert(cat);
            } catch (DuplicateKeyException ignored) {
                // Concurrent request already registered the same custom category
            }
        }
    }

    @Override
    public List<Map<String, Object>> listVisibleCourses(Integer currentUserId, boolean isAdmin) {
        LambdaQueryWrapper<CustomCourse> query = new LambdaQueryWrapper<>();
        if (!isAdmin) {
            if (currentUserId != null) {
                query.and(w -> w.eq(CustomCourse::getIsPublic, true).or().eq(CustomCourse::getAuthorId, currentUserId));
            } else {
                query.eq(CustomCourse::getIsPublic, true);
            }
        }
        query.orderByAsc(CustomCourse::getId);
        List<CustomCourse> courses = courseMapper.selectList(query);
        if (courses == null || courses.isEmpty()) {
            return List.of();
        }

        List<Long> courseIds = courses.stream().map(CustomCourse::getId).toList();
        List<CustomCourseChapter> allChapters = chapterMapper.selectList(
                chapterDirectory()
                        .in(CustomCourseChapter::getCourseId, courseIds)
                        .orderByAsc(CustomCourseChapter::getSortOrder)
                        .orderByAsc(CustomCourseChapter::getId)
        );
        Map<Long, List<Map<String, Object>>> chaptersByCourse = new HashMap<>();
        if (allChapters != null) {
            for (CustomCourseChapter ch : allChapters) {
                chaptersByCourse
                        .computeIfAbsent(ch.getCourseId(), k -> new ArrayList<>())
                        .add(toChapterSummary(ch));
            }
        }

        List<Map<String, Object>> result = new ArrayList<>(courses.size());
        for (CustomCourse course : courses) {
            List<Map<String, Object>> chs = chaptersByCourse.getOrDefault(course.getId(), List.of());
            result.add(toCourseMap(course, chs));
        }
        return result;
    }

    @Override
    public Map<String, Object> getCourseDetailBySlug(String slug, Integer currentUserId, boolean isAdmin) {
        CustomCourse course = requireVisibleCourseBySlug(slug, currentUserId, isAdmin);
        List<CustomCourseChapter> chapters = listOrderedChapters(course.getId());
        List<Map<String, Object>> chapterSummaries = chapters.stream().map(this::toChapterSummary).toList();
        return toCourseMap(course, chapterSummaries);
    }

    @Override
    public Map<String, Object> getChapterDetail(String courseSlug, String chapterSlug, Integer currentUserId, boolean isAdmin) {
        CustomCourse course = requireVisibleCourseBySlug(courseSlug, currentUserId, isAdmin);
        List<CustomCourseChapter> chapters = listOrderedChapters(course.getId());
        if (chapters.isEmpty()) {
            throw new IllegalArgumentException("该课程暂未添加章节内容");
        }
        int targetIdx = -1;
        for (int i = 0; i < chapters.size(); i++) {
            if (Objects.equals(chapters.get(i).getSlug(), chapterSlug)) {
                targetIdx = i;
                break;
            }
        }
        if (targetIdx < 0) {
            throw new IllegalArgumentException("未找到对应课程章节");
        }

        CustomCourseChapter current = chapterMapper.selectById(chapters.get(targetIdx).getId());
        if (current == null || !Objects.equals(current.getCourseId(), course.getId())) {
            throw new IllegalArgumentException("章节已发生变化，请刷新");
        }
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("course", toCourseMap(course, chapters.stream().map(this::toChapterSummary).toList()));
        resp.put("chapter", toChapterDetail(current));
        resp.put("chapterNumber", targetIdx + 1);
        resp.put("totalChapters", chapters.size());
        if (targetIdx > 0) {
            CustomCourseChapter prev = chapters.get(targetIdx - 1);
            resp.put("prevChapter", Map.of(
                    "label", prev.getTitle(),
                    "href", "/study/course/" + course.getSlug() + "/" + prev.getSlug()
            ));
        }
        if (targetIdx < chapters.size() - 1) {
            CustomCourseChapter next = chapters.get(targetIdx + 1);
            resp.put("nextChapter", Map.of(
                    "label", next.getTitle(),
                    "href", "/study/course/" + course.getSlug() + "/" + next.getSlug()
            ));
        }
        return resp;
    }

    @Override
    @Transactional
    public Map<String, Object> createCourse(Integer userId, Map<String, Object> payload) {
        if (userId == null) {
            throw new AccessDeniedException("请登录后再创建课程");
        }
        String title = str(payload.get("title"));
        if (title.isEmpty()) {
            throw new IllegalArgumentException("课程名称不能为空");
        }
        if (title.length() > 120) {
            throw new IllegalArgumentException("课程名称不能超过 120 个字符");
        }
        String rawSlug = str(payload.get("slug"));
        String slug = ensureUniqueCourseSlug(normalizeSlug(rawSlug.isEmpty() ? title : rawSlug, "course"));
        String code = str(payload.get("code"));
        if (code.isEmpty()) {
            code = truncateCodePoints(title, 2, 16);
        } else {
            code = truncateCodePoints(code, 8, 16);
        }
        String category = str(payload.get("category"));
        if (category.isEmpty()) category = "计算机";
        if (category.length() > 64) {
            throw new IllegalArgumentException("学科名称不能超过 64 个字符");
        }

        String themeKey = str(payload.get("themeKey"));
        if (!VALID_THEMES.contains(themeKey)) themeKey = inferThemeKey(category);

        ensureCustomCategoryRegistered(category, themeKey, userId);

        String icon = str(payload.get("icon"));
        if (icon.isEmpty()) icon = "📘";
        icon = truncateCodePoints(icon, 16, 32);

        String subtitle = str(payload.get("subtitle"));
        if (subtitle.isEmpty()) subtitle = "CUSTOM COURSE · 交互式双页讲义";
        if (subtitle.length() > 160) {
            throw new IllegalArgumentException("课程副标题不能超过 160 个字符");
        }

        String description = str(payload.get("description"));
        if (description.isEmpty()) description = title + " 系统化课程讲义，包含核心原理、代码实战与 AI 伴学。";

        int totalHours = parseIntOr(payload.get("totalHours"), 10, 1, 500);
        boolean isPublic = parseBoolOr(payload.get("isPublic"), true);

        User author = userMapper != null ? userMapper.selectById(userId) : null;
        String authorName = author != null
                ? Optional.ofNullable(author.getNickname()).filter(s -> !s.isBlank()).orElse(author.getUsername())
                : "创作者";

        CustomCourse course = CustomCourse.builder()
                .slug(slug)
                .title(title)
                .subtitle(subtitle)
                .code(code)
                .category(category)
                .themeKey(themeKey)
                .icon(icon)
                .description(description)
                .totalHours(totalHours)
                .isPublic(isPublic)
                .authorId(userId)
                .authorName(authorName)
                .build();
        courseMapper.insert(course);

        List<Map<String, Object>> createdChapters = new ArrayList<>();
        Object rawChapters = payload.get("chapters");
        if (rawChapters instanceof List<?> list && !list.isEmpty()) {
            int order = 1;
            for (Object item : list) {
                if (item instanceof Map<?, ?> rawMap) {
                    @SuppressWarnings("unchecked")
                    Map<String, Object> chPayload = new HashMap<>((Map<String, Object>) rawMap);
                    chPayload.putIfAbsent("sortOrder", order);
                    createdChapters.add(createChapterInternal(course.getId(), chPayload, order, ""));
                    order++;
                }
            }
        }
        return toCourseMap(course, createdChapters);
    }

    @Override
    public Map<String, Object> updateCourse(Long courseId, Integer userId, boolean isAdmin, Map<String, Object> payload) {
        CustomCourse course = requireEditableCourse(courseId, userId, isAdmin);
        if (payload.containsKey("title")) {
            String title = str(payload.get("title"));
            if (title.isEmpty()) throw new IllegalArgumentException("课程名称不能为空");
            if (title.length() > 120) throw new IllegalArgumentException("课程名称不能超过 120 个字符");
            course.setTitle(title);
        }
        if (payload.containsKey("subtitle")) {
            String subtitle = str(payload.get("subtitle"));
            if (subtitle.length() > 160) throw new IllegalArgumentException("课程副标题不能超过 160 个字符");
            course.setSubtitle(subtitle);
        }
        if (payload.containsKey("code")) {
            String code = str(payload.get("code"));
            if (!code.isEmpty()) course.setCode(truncateCodePoints(code, 8, 16));
        }
        if (payload.containsKey("themeKey")) {
            String tk = str(payload.get("themeKey"));
            if (VALID_THEMES.contains(tk)) course.setThemeKey(tk);
        }
        if (payload.containsKey("category")) {
            String cat = str(payload.get("category"));
            if (cat.length() > 64) throw new IllegalArgumentException("学科名称不能超过 64 个字符");
            if (!cat.isEmpty()) {
                ensureCustomCategoryRegistered(cat, course.getThemeKey(), userId);
                course.setCategory(cat);
            }
        }
        if (payload.containsKey("icon")) {
            String ic = str(payload.get("icon"));
            if (!ic.isEmpty()) course.setIcon(truncateCodePoints(ic, 16, 32));
        }
        if (payload.containsKey("description")) course.setDescription(str(payload.get("description")));
        if (payload.containsKey("totalHours")) {
            course.setTotalHours(parseIntOr(payload.get("totalHours"), Optional.ofNullable(course.getTotalHours()).orElse(10), 1, 500));
        }
        if (payload.containsKey("isPublic")) {
            course.setIsPublic(parseBoolOr(payload.get("isPublic"), Boolean.TRUE.equals(course.getIsPublic())));
        }
        courseMapper.updateById(course);
        List<Map<String, Object>> chapters = listOrderedChapters(course.getId()).stream().map(this::toChapterSummary).toList();
        return toCourseMap(course, chapters);
    }

    @Override
    @Transactional
    public void deleteCourse(Long courseId, Integer userId, boolean isAdmin) {
        courseMapper.lockCourse(courseId);
        requireEditableCourse(courseId, userId, isAdmin);
        chapterMapper.delete(new LambdaQueryWrapper<CustomCourseChapter>().eq(CustomCourseChapter::getCourseId, courseId));
        courseMapper.deleteById(courseId);
    }

    @Override
    @Transactional
    public Map<String, Object> createChapter(Long courseId, Integer userId, boolean isAdmin, Map<String, Object> payload) {
        courseMapper.lockCourse(courseId);
        requireEditableCourse(courseId, userId, isAdmin);
        String requestId = str(payload.get("requestId"));
        if (!requestId.isEmpty() && !requestIdsReady) {
            requestIdsReady = chapterMapper.hasRequestId() == 1;
            if (!requestIdsReady) requestId = "";
        }
        if (!requestId.isEmpty()) {
            if (!requestId.matches("[a-zA-Z0-9_-]{16,64}")) throw new IllegalArgumentException("请求标识格式错误");
            var previous = chapterMapper.selectOne(new LambdaQueryWrapper<CustomCourseChapter>()
                    .eq(CustomCourseChapter::getCourseId, courseId)
                    .eq(CustomCourseChapter::getRequestId, requestId));
            if (previous != null) return toChapterDetail(previous);
        }
        int nextOrder = chapterMapper.maxOrder(courseId) + 1;
        return createChapterInternal(courseId, payload, nextOrder, requestId);
    }

    private Map<String, Object> createChapterInternal(Long courseId, Map<String, Object> payload, int defaultOrder, String requestId) {
        String title = str(payload.get("title"));
        if (title.isEmpty()) {
            throw new IllegalArgumentException("章节标题不能为空");
        }
        if (title.length() > 160) {
            throw new IllegalArgumentException("章节标题不能超过 160 个字符");
        }
        int sortOrder = parseIntOr(payload.get("sortOrder"), defaultOrder, 1, 9999);
        String rawSlug = str(payload.get("slug"));
        String baseSlug = rawSlug.isEmpty() ? normalizeSlug(title, "ch-" + sortOrder) : normalizeSlug(rawSlug, "ch-" + sortOrder);
        String slug = ensureUniqueChapterSlug(courseId, baseSlug);
        String description = str(payload.get("description"));
        if (description.length() > 255) {
            throw new IllegalArgumentException("章节简介不能超过 255 个字符");
        }
        String spreadsJson = str(payload.get("spreadsJson"));
        if (spreadsJson.isEmpty()) {
            spreadsJson = DEFAULT_SPREADS_JSON;
        } else {
            validateSpreadsJson(spreadsJson);
        }

        CustomCourseChapter ch = CustomCourseChapter.builder()
                .courseId(courseId)
                .slug(slug)
                .title(title)
                .description(description)
                .sortOrder(sortOrder)
                .spreadsJson(spreadsJson)
                .build();
        if (!requestId.isEmpty()) ch.setRequestId(requestId);
        chapterMapper.insert(ch);
        return toChapterDetail(ch);
    }

    @Override
    @Transactional
    public Map<String, Object> updateChapter(Long courseId, Long chapterId, Integer userId, boolean isAdmin, Map<String, Object> payload) {
        courseMapper.lockCourse(courseId);
        requireEditableCourse(courseId, userId, isAdmin);
        CustomCourseChapter ch = chapterMapper.selectById(chapterId);
        if (ch == null || !Objects.equals(ch.getCourseId(), courseId)) {
            throw new IllegalArgumentException("章节不存在或不属于当前课程");
        }
        if (payload.containsKey("title")) {
            String title = str(payload.get("title"));
            if (title.isEmpty()) throw new IllegalArgumentException("章节标题不能为空");
            if (title.length() > 160) throw new IllegalArgumentException("章节标题不能超过 160 个字符");
            ch.setTitle(title);
        }
        if (payload.containsKey("description")) {
            String desc = str(payload.get("description"));
            if (desc.length() > 255) throw new IllegalArgumentException("章节简介不能超过 255 个字符");
            ch.setDescription(desc);
        }
        if (payload.containsKey("sortOrder")) {
            ch.setSortOrder(parseIntOr(payload.get("sortOrder"), Optional.ofNullable(ch.getSortOrder()).orElse(1), 1, 9999));
        }
        if (payload.containsKey("spreadsJson")) {
            String spreadsJson = str(payload.get("spreadsJson"));
            if (!spreadsJson.isEmpty()) {
                validateSpreadsJson(spreadsJson);
                ch.setSpreadsJson(spreadsJson);
            }
        }
        chapterMapper.updateById(ch);
        return toChapterDetail(ch);
    }

    @Override
    @Transactional
    public void deleteChapter(Long courseId, Long chapterId, Integer userId, boolean isAdmin) {
        courseMapper.lockCourse(courseId);
        requireEditableCourse(courseId, userId, isAdmin);
        CustomCourseChapter ch = chapterMapper.selectById(chapterId);
        if (ch == null || !Objects.equals(ch.getCourseId(), courseId)) {
            throw new IllegalArgumentException("章节不存在或不属于当前课程");
        }
        chapterMapper.deleteById(chapterId);
    }

    private CustomCourse requireVisibleCourseBySlug(String slug, Integer currentUserId, boolean isAdmin) {
        CustomCourse course = courseMapper.selectOne(
                new LambdaQueryWrapper<CustomCourse>().eq(CustomCourse::getSlug, slug)
        );
        if (course == null) {
            throw new IllegalArgumentException("课程不存在");
        }
        if (!Boolean.TRUE.equals(course.getIsPublic())
                && !isAdmin
                && (currentUserId == null || !Objects.equals(course.getAuthorId(), currentUserId))) {
            throw new AccessDeniedException("该课程暂未公开，仅作者与管理员可访问");
        }
        return course;
    }

    private CustomCourse requireEditableCourse(Long courseId, Integer userId, boolean isAdmin) {
        if (userId == null) {
            throw new AccessDeniedException("请登录后再操作课程");
        }
        CustomCourse course = courseMapper.selectById(courseId);
        if (course == null) {
            throw new IllegalArgumentException("课程不存在");
        }
        if (!isAdmin && !Objects.equals(course.getAuthorId(), userId)) {
            throw new AccessDeniedException("无权修改他人的课程");
        }
        return course;
    }

    private LambdaQueryWrapper<CustomCourseChapter> chapterDirectory() {
        return new LambdaQueryWrapper<CustomCourseChapter>().select(
                CustomCourseChapter::getId, CustomCourseChapter::getCourseId, CustomCourseChapter::getSlug,
                CustomCourseChapter::getTitle, CustomCourseChapter::getDescription, CustomCourseChapter::getSortOrder);
    }

    private List<CustomCourseChapter> listOrderedChapters(Long courseId) {
        List<CustomCourseChapter> list = chapterMapper.selectList(
                chapterDirectory()
                        .eq(CustomCourseChapter::getCourseId, courseId)
                        .orderByAsc(CustomCourseChapter::getSortOrder)
                        .orderByAsc(CustomCourseChapter::getId)
        );
        return list == null ? List.of() : list;
    }

    private String ensureUniqueCourseSlug(String baseSlug) {
        String safeBase = RESERVED_SLUGS.contains(baseSlug) ? "course-" + baseSlug : baseSlug;
        String candidate = safeBase;
        int suffix = 2;
        while (courseMapper.selectCount(new LambdaQueryWrapper<CustomCourse>().eq(CustomCourse::getSlug, candidate)) > 0) {
            candidate = safeBase + "-" + suffix++;
        }
        return candidate;
    }

    private String ensureUniqueChapterSlug(Long courseId, String baseSlug) {
        String candidate = baseSlug;
        int suffix = 2;
        while (chapterMapper.selectCount(
                new LambdaQueryWrapper<CustomCourseChapter>()
                        .eq(CustomCourseChapter::getCourseId, courseId)
                        .eq(CustomCourseChapter::getSlug, candidate)
        ) > 0) {
            candidate = baseSlug + "-" + suffix++;
        }
        return candidate;
    }

    static String normalizeSlug(String raw, String fallbackPrefix) {
        String cleaned = raw == null ? "" : raw.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9-]+", "-")
                .replaceAll("-{2,}", "-")
                .replaceAll("^-|-$", "");
        if (cleaned.isEmpty()) {
            return fallbackPrefix + "-" + UUID.randomUUID().toString().substring(0, 6);
        }
        return cleaned.length() > 80 ? cleaned.substring(0, 80).replaceAll("-$", "") : cleaned;
    }

    private static String inferThemeKey(String category) {
        if (category.contains("人工") || category.contains("AI")) return "ai";
        if (category.contains("安全")) return "security";
        if (category.contains("软件") || category.contains("架构")) return "software";
        if (category.contains("计算机")) return "computer";
        return "cyan";
    }

    private static String str(Object val) {
        return val == null ? "" : String.valueOf(val).trim();
    }

    private static String truncateCodePoints(String text, int maxCodePoints, int maxUtf16Len) {
        if (text == null || text.isEmpty()) return "";
        int i = 0;
        int cpCount = 0;
        while (i < text.length() && cpCount < maxCodePoints) {
            int charCount = Character.charCount(text.codePointAt(i));
            if (i + charCount > maxUtf16Len) break;
            i += charCount;
            cpCount++;
        }
        return text.substring(0, i);
    }

    private static void validateSpreadsJson(String raw) {
        try {
            JsonNode root = OBJECT_MAPPER.readTree(raw);
            if (root == null || !root.isArray() || root.isEmpty()) {
                throw new IllegalArgumentException("章节双页讲义数据格式无效");
            }
            for (JsonNode item : root) {
                if (item == null || !item.isObject()) {
                    throw new IllegalArgumentException("章节双页讲义数据格式无效");
                }
            }
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalArgumentException("章节双页讲义数据格式无效");
        }
    }

    private static int parseIntOr(Object val, int def, int min, int max) {
        if (val == null) return def;
        try {
            int parsed = Integer.parseInt(String.valueOf(val).trim());
            return Math.max(min, Math.min(max, parsed));
        } catch (NumberFormatException e) {
            return def;
        }
    }

    private static boolean parseBoolOr(Object val, boolean def) {
        if (val == null) return def;
        if (val instanceof Boolean b) return b;
        String s = String.valueOf(val).trim().toLowerCase(Locale.ROOT);
        if ("true".equals(s) || "1".equals(s)) return true;
        if ("false".equals(s) || "0".equals(s)) return false;
        return def;
    }

    private Map<String, Object> toCategoryMap(CustomCourseCategory cat) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", cat.getId());
        map.put("name", cat.getName());
        map.put("themeKey", Optional.ofNullable(cat.getThemeKey()).orElse("cyan"));
        map.put("icon", Optional.ofNullable(cat.getIcon()).orElse("📚"));
        map.put("description", Optional.ofNullable(cat.getDescription()).orElse(""));
        map.put("sortOrder", Optional.ofNullable(cat.getSortOrder()).orElse(10));
        map.put("authorId", cat.getAuthorId());
        return map;
    }

    private Map<String, Object> toCourseMap(CustomCourse c, List<Map<String, Object>> chapters) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", c.getId());
        map.put("slug", c.getSlug());
        map.put("title", c.getTitle());
        map.put("subtitle", c.getSubtitle());
        map.put("code", c.getCode());
        map.put("category", c.getCategory());
        map.put("themeKey", c.getThemeKey());
        map.put("icon", c.getIcon());
        map.put("description", c.getDescription());
        map.put("totalHours", c.getTotalHours());
        map.put("isPublic", Boolean.TRUE.equals(c.getIsPublic()));
        map.put("authorId", c.getAuthorId());
        map.put("authorName", c.getAuthorName());
        map.put("chapters", chapters);
        map.put("chapterCount", chapters.size());
        return map;
    }

    private Map<String, Object> toChapterSummary(CustomCourseChapter ch) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", ch.getId());
        map.put("courseId", ch.getCourseId());
        map.put("slug", ch.getSlug());
        map.put("title", ch.getTitle());
        map.put("description", Optional.ofNullable(ch.getDescription()).orElse(""));
        map.put("sortOrder", Optional.ofNullable(ch.getSortOrder()).orElse(1));
        return map;
    }

    private Map<String, Object> toChapterDetail(CustomCourseChapter ch) {
        Map<String, Object> map = toChapterSummary(ch);
        map.put("spreadsJson", Optional.ofNullable(ch.getSpreadsJson()).orElse(DEFAULT_SPREADS_JSON));
        return map;
    }
}
