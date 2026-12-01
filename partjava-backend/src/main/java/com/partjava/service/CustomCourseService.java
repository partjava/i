package com.partjava.service;

import java.util.List;
import java.util.Map;

public interface CustomCourseService {

    List<Map<String, Object>> listCategories();

    Map<String, Object> createCategory(Integer userId, Map<String, Object> payload);

    void deleteCategory(Long categoryId, Integer userId, boolean isAdmin);

    List<Map<String, Object>> listVisibleCourses(Integer currentUserId, boolean isAdmin);

    Map<String, Object> getCourseDetailBySlug(String slug, Integer currentUserId, boolean isAdmin);

    Map<String, Object> getChapterDetail(String courseSlug, String chapterSlug, Integer currentUserId, boolean isAdmin);

    Map<String, Object> createCourse(Integer userId, Map<String, Object> payload);

    Map<String, Object> updateCourse(Long courseId, Integer userId, boolean isAdmin, Map<String, Object> payload);

    void deleteCourse(Long courseId, Integer userId, boolean isAdmin);

    Map<String, Object> createChapter(Long courseId, Integer userId, boolean isAdmin, Map<String, Object> payload);

    Map<String, Object> updateChapter(Long courseId, Long chapterId, Integer userId, boolean isAdmin, Map<String, Object> payload);

    void deleteChapter(Long courseId, Long chapterId, Integer userId, boolean isAdmin);
}
