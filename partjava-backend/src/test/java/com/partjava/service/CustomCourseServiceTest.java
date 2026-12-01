package com.partjava.service;

import com.partjava.entity.CustomCourse;
import com.partjava.entity.CustomCourseCategory;
import com.partjava.entity.CustomCourseChapter;
import com.partjava.entity.User;
import com.partjava.repository.CustomCourseCategoryMapper;
import com.partjava.repository.CustomCourseChapterMapper;
import com.partjava.repository.CustomCourseMapper;
import com.partjava.repository.UserMapper;
import com.partjava.service.impl.CustomCourseServiceImpl;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class CustomCourseServiceTest {

    @Test
    void createCourseGeneratesSlugAndInitialChaptersAndAutoRegistersCustomDiscipline() {
        var courseMapper = mock(CustomCourseMapper.class);
        var chapterMapper = mock(CustomCourseChapterMapper.class);
        var categoryMapper = mock(CustomCourseCategoryMapper.class);
        var userMapper = mock(UserMapper.class);

        when(userMapper.selectById(5)).thenReturn(User.builder().id(5L).username("alice").nickname("Alice").build());
        when(courseMapper.selectCount(any())).thenReturn(0L);
        when(chapterMapper.selectCount(any())).thenReturn(0L);
        when(categoryMapper.selectCount(any())).thenReturn(0L);
        doAnswer(inv -> {
            CustomCourse c = inv.getArgument(0);
            c.setId(42L);
            return 1;
        }).when(courseMapper).insert(any(CustomCourse.class));
        doAnswer(inv -> {
            CustomCourseChapter ch = inv.getArgument(0);
            ch.setId(101L);
            return 1;
        }).when(chapterMapper).insert(any(CustomCourseChapter.class));

        var service = new CustomCourseServiceImpl(courseMapper, chapterMapper, categoryMapper, userMapper);
        Map<String, Object> created = service.createCourse(5, Map.of(
                "title", "Rust 系统编程",
                "category", "数学",
                "themeKey", "rose",
                "chapters", List.of(Map.of("title", "所有权与借用"))
        ));

        assertEquals(42L, created.get("id"));
        assertEquals("rust", created.get("slug"));
        assertEquals("数学", created.get("category"));
        assertEquals("Alice", created.get("authorName"));
        assertEquals(1, created.get("chapterCount"));
        verify(categoryMapper, times(1)).insert(any(CustomCourseCategory.class));
        verify(chapterMapper, times(1)).insert(any(CustomCourseChapter.class));
    }

    @Test
    void customDisciplineCrudPreventsDuplicatesAndDeletingNonEmptyCategory() {
        var courseMapper = mock(CustomCourseMapper.class);
        var chapterMapper = mock(CustomCourseChapterMapper.class);
        var categoryMapper = mock(CustomCourseCategoryMapper.class);
        var userMapper = mock(UserMapper.class);

        when(categoryMapper.selectCount(any())).thenReturn(0L);
        doAnswer(inv -> {
            CustomCourseCategory cat = inv.getArgument(0);
            cat.setId(9L);
            return 1;
        }).when(categoryMapper).insert(any(CustomCourseCategory.class));

        var service = new CustomCourseServiceImpl(courseMapper, chapterMapper, categoryMapper, userMapper);
        assertThrows(IllegalArgumentException.class, () -> service.createCategory(5, Map.of("name", "计算机")));

        Map<String, Object> created = service.createCategory(5, Map.of("name", "数学", "themeKey", "rose", "icon", "📐"));
        assertEquals(9L, created.get("id"));
        assertEquals("数学", created.get("name"));

        when(categoryMapper.selectById(9L)).thenReturn(
                CustomCourseCategory.builder().id(9L).name("数学").authorId(5).build()
        );
        when(courseMapper.selectCount(any())).thenReturn(1L);
        assertThrows(IllegalArgumentException.class, () -> service.deleteCategory(9L, 5, false));

        when(courseMapper.selectCount(any())).thenReturn(0L);
        service.deleteCategory(9L, 5, false);
        verify(categoryMapper).deleteById(9L);
    }

    @Test
    void nonOwnerCannotEditOrDeleteCourseWhileOwnerCan() {
        var courseMapper = mock(CustomCourseMapper.class);
        var chapterMapper = mock(CustomCourseChapterMapper.class);
        var categoryMapper = mock(CustomCourseCategoryMapper.class);
        var userMapper = mock(UserMapper.class);

        CustomCourse existing = CustomCourse.builder()
                .id(12L)
                .slug("custom-rust")
                .title("Rust 入门")
                .category("计算机")
                .themeKey("computer")
                .isPublic(false)
                .authorId(7)
                .build();
        when(courseMapper.selectById(12L)).thenReturn(existing);
        when(courseMapper.selectOne(any())).thenReturn(existing);
        when(chapterMapper.selectList(any())).thenReturn(List.of());

        var service = new CustomCourseServiceImpl(courseMapper, chapterMapper, categoryMapper, userMapper);

        assertThrows(AccessDeniedException.class, () -> service.getCourseDetailBySlug("custom-rust", 8, false));
        assertThrows(AccessDeniedException.class, () -> service.updateCourse(12L, 8, false, Map.of("title", "恶意修改")));
        assertThrows(AccessDeniedException.class, () -> service.deleteCourse(12L, 8, false));

        Map<String, Object> updated = service.updateCourse(12L, 7, false, Map.of("title", "Rust 进阶", "isPublic", true));
        assertEquals("Rust 进阶", updated.get("title"));
        assertEquals(true, updated.get("isPublic"));

        service.deleteCourse(12L, 7, false);
        verify(chapterMapper).delete(any());
        verify(courseMapper).deleteById(12L);
    }
}
