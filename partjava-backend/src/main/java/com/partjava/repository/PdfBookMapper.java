package com.partjava.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.partjava.entity.PdfBook;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface PdfBookMapper extends BaseMapper<PdfBook> {
    @org.apache.ibatis.annotations.Select("SELECT id FROM pdf_books WHERE id=#{id} FOR UPDATE")
    Long lockBook(Long id);

    @org.apache.ibatis.annotations.Insert("INSERT IGNORE INTO study_sync_receipts(user_id,request_id) VALUES (#{userId},#{requestId})")
    int claimReading(@org.apache.ibatis.annotations.Param("userId") Integer userId,
                     @org.apache.ibatis.annotations.Param("requestId") String requestId);

}
