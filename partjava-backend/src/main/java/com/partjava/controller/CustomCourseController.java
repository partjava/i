package com.partjava.controller;

import com.partjava.common.api.ApiResponse;
import com.partjava.service.CustomCourseService;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/courses")
public class CustomCourseController {

    private final CustomCourseService customCourseService;

    public CustomCourseController(CustomCourseService customCourseService) {
        this.customCourseService = customCourseService;
    }

    private boolean isCurrentUserAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getAuthorities() == null) return false;
        for (GrantedAuthority ga : auth.getAuthorities()) {
            String role = ga.getAuthority();
            if ("ROLE_ADMIN".equalsIgnoreCase(role) || "ROLE_OWNER".equalsIgnoreCase(role)) {
                return true;
            }
        }
        return false;
    }

    @GetMapping("/categories")
    public ApiResponse<List<Map<String, Object>>> listCategories() {
        return ApiResponse.success(customCourseService.listCategories());
    }

    @PostMapping("/categories")
    public ApiResponse<Map<String, Object>> createCategory(
            @RequestAttribute(value = "userId", required = false) Integer userId,
            @RequestBody Map<String, Object> payload) {
        return ApiResponse.success(customCourseService.createCategory(userId, payload));
    }

    @DeleteMapping("/categories/{id}")
    public ApiResponse<Void> deleteCategory(
            @PathVariable Long id,
            @RequestAttribute(value = "userId", required = false) Integer userId) {
        customCourseService.deleteCategory(id, userId, isCurrentUserAdmin());
        return ApiResponse.success(null);
    }

    @GetMapping
    public ApiResponse<List<Map<String, Object>>> listCourses(
            @RequestAttribute(value = "userId", required = false) Integer userId) {
        return ApiResponse.success(customCourseService.listVisibleCourses(userId, isCurrentUserAdmin()));
    }

    @GetMapping("/{slug}")
    public ApiResponse<Map<String, Object>> getCourse(
            @PathVariable String slug,
            @RequestAttribute(value = "userId", required = false) Integer userId) {
        return ApiResponse.success(customCourseService.getCourseDetailBySlug(slug, userId, isCurrentUserAdmin()));
    }

    @GetMapping("/{slug}/chapters/{chapterSlug}")
    public ApiResponse<Map<String, Object>> getChapter(
            @PathVariable String slug,
            @PathVariable String chapterSlug,
            @RequestAttribute(value = "userId", required = false) Integer userId) {
        return ApiResponse.success(customCourseService.getChapterDetail(slug, chapterSlug, userId, isCurrentUserAdmin()));
    }

    @PostMapping
    public ApiResponse<Map<String, Object>> createCourse(
            @RequestAttribute(value = "userId", required = false) Integer userId,
            @RequestBody Map<String, Object> payload) {
        return ApiResponse.success(customCourseService.createCourse(userId, payload));
    }

    @PutMapping("/{id}")
    public ApiResponse<Map<String, Object>> updateCourse(
            @PathVariable Long id,
            @RequestAttribute(value = "userId", required = false) Integer userId,
            @RequestBody Map<String, Object> payload) {
        return ApiResponse.success(customCourseService.updateCourse(id, userId, isCurrentUserAdmin(), payload));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteCourse(
            @PathVariable Long id,
            @RequestAttribute(value = "userId", required = false) Integer userId) {
        customCourseService.deleteCourse(id, userId, isCurrentUserAdmin());
        return ApiResponse.success(null);
    }

    @PostMapping("/{courseId}/chapters")
    public ApiResponse<Map<String, Object>> createChapter(
            @PathVariable Long courseId,
            @RequestAttribute(value = "userId", required = false) Integer userId,
            @RequestBody Map<String, Object> payload) {
        return ApiResponse.success(customCourseService.createChapter(courseId, userId, isCurrentUserAdmin(), payload));
    }

    @PutMapping("/{courseId}/chapters/{chapterId}")
    public ApiResponse<Map<String, Object>> updateChapter(
            @PathVariable Long courseId,
            @PathVariable Long chapterId,
            @RequestAttribute(value = "userId", required = false) Integer userId,
            @RequestBody Map<String, Object> payload) {
        return ApiResponse.success(customCourseService.updateChapter(courseId, chapterId, userId, isCurrentUserAdmin(), payload));
    }

    @DeleteMapping("/{courseId}/chapters/{chapterId}")
    public ApiResponse<Void> deleteChapter(
            @PathVariable Long courseId,
            @PathVariable Long chapterId,
            @RequestAttribute(value = "userId", required = false) Integer userId) {
        customCourseService.deleteChapter(courseId, chapterId, userId, isCurrentUserAdmin());
        return ApiResponse.success(null);
    }
}
