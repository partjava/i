package com.partjava.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.partjava.entity.CustomCourseChapter;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface CustomCourseChapterMapper extends BaseMapper<CustomCourseChapter> {
    @org.apache.ibatis.annotations.Select("SELECT COALESCE(MAX(sort_order),0) FROM custom_course_chapters WHERE course_id=#{id}")
    int maxOrder(Long id);

    @org.apache.ibatis.annotations.Select("""
            SELECT COUNT(*) FROM information_schema.columns WHERE table_schema=DATABASE()
            AND table_name='custom_course_chapters' AND column_name='request_id'
            """)
    int hasRequestId();
}
