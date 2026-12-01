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
@TableName("custom_courses")
public class CustomCourse {
    @TableId(type = IdType.AUTO)
    private Long id;

    private String slug;
    private String title;
    private String subtitle;
    private String code;
    private String category;
    private String themeKey;
    private String icon;
    private String description;
    private Integer totalHours;
    private Boolean isPublic;
    private Integer authorId;
    private String authorName;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
