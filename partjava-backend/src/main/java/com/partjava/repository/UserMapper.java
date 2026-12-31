package com.partjava.repository;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.partjava.entity.User;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface UserMapper extends BaseMapper<User> {
    default User lockAccount(Number id) {
        return selectOne(new com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper<User>()
                .eq(User::getId, id).last("FOR UPDATE"));
    }

    default void saveMembership(User user) {
        var fields = new com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper<User>()
                .eq(User::getId, user.getId())
                .set(User::getVip, user.getVip())
                .set(User::getVipLevel, user.getVipLevel())
                .set(User::getVipExpireTime, user.getVipExpireTime());
        update(null, fields);
    }

}
