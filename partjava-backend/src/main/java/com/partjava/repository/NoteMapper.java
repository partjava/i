package com.partjava.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.partjava.entity.Note;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface NoteMapper extends BaseMapper<Note> {

    // 先按索引计数、排序并分页，再为当页读取标题和标签等目录字段。
    @org.apache.ibatis.annotations.Select("""
        <script>
        SELECT notes.id,notes.title,notes.category,notes.technology,notes.subcategory,notes.tags,
               notes.is_public,notes.author_id,notes.parent_id,notes.sort_order,notes.is_pinned,
               notes.created_at,notes.updated_at FROM notes
        JOIN (
            SELECT notes.id, notes.is_pinned, notes.updated_at,
                   (SELECT COUNT(*) FROM
                    <choose><when test="likes">note_likes</when><otherwise>note_bookmarks</otherwise></choose>
                    i WHERE i.note_id=notes.id) AS amount
            FROM notes
            ${ew.customSqlSegment}
        ) page_ids ON page_ids.id=notes.id
        ORDER BY page_ids.is_pinned DESC, page_ids.amount DESC, page_ids.updated_at DESC, page_ids.id DESC
        </script>
        """)
    @org.apache.ibatis.annotations.ResultMap("mybatis-plus_Note")
    java.util.List<Note> rankedCatalog(
            @org.apache.ibatis.annotations.Param("ew") com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper<Note> query,
            @org.apache.ibatis.annotations.Param("likes") boolean likes);
}
