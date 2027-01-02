package com.partjava.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.partjava.entity.CustomCourse;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface CustomCourseMapper extends BaseMapper<CustomCourse> {
    @org.apache.ibatis.annotations.Select("SELECT id FROM custom_courses WHERE id=#{id} FOR UPDATE")
    Long lockCourse(Long id);
}
