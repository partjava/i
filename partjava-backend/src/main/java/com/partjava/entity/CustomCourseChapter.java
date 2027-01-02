package com.partjava.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@TableName("custom_course_chapters")
public class CustomCourseChapter {
    @TableId(type = IdType.AUTO)
    private Long id;

    private Long courseId;
    @com.baomidou.mybatisplus.annotation.TableField(select = false)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private String requestId;
    private String slug;
    private String title;
    private String description;
    private Integer sortOrder;
    private String spreadsJson;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
