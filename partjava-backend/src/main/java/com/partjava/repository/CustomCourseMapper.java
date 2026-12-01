package com.partjava.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.partjava.entity.CustomCourse;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface CustomCourseMapper extends BaseMapper<CustomCourse> {
}
