package com.partjava.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.partjava.entity.UserChallengeRecord;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface UserChallengeRecordMapper extends BaseMapper<UserChallengeRecord> {
    @org.apache.ibatis.annotations.Select("SELECT id FROM users WHERE id = #{id} FOR UPDATE")
    Long lockProgressOwner(@org.apache.ibatis.annotations.Param("id") Integer id);
}
