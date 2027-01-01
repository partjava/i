package com.partjava.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.partjava.dto.response.UserProfileResp;
import com.partjava.entity.User;
import com.partjava.entity.UserProfile;
import com.partjava.repository.UserMapper;
import com.partjava.repository.UserProfileMapper;
import com.partjava.service.impl.UserProfileServiceImpl;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class UserProfileServiceTest {
    @org.junit.jupiter.api.BeforeAll
    static void initializeTableMetadata() {
        var assistant = new org.apache.ibatis.builder.MapperBuilderAssistant(
                new com.baomidou.mybatisplus.core.MybatisConfiguration(), "test");
        assistant.setCurrentNamespace(UserProfileServiceTest.class.getName());
        com.baomidou.mybatisplus.core.metadata.TableInfoHelper.initTableInfo(assistant, User.class);
    }

    @Test
    void textEditWithStoredLargeAvatarUpdatesBothRecords() {
        var users = mock(UserMapper.class);
        var profiles = mock(UserProfileMapper.class);
        var image = "data:image/jpeg;base64," + "a".repeat(10000);
        var user = User.builder().id(7L).nickname("Old name").avatar(image).build();
        var profile = UserProfile.builder().id(1L).userId(7L).avatar(image).build();
        when(users.selectById(7L)).thenReturn(user);
        when(profiles.selectOne(any())).thenReturn(profile);
        var service = new UserProfileServiceImpl(users, profiles, new ObjectMapper());

        service.updateUserProfile(7L, UserProfileResp.builder()
                .name("Updated name").bio("Updated bio").image(image).build());

        var patch = org.mockito.ArgumentCaptor.forClass(
                com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper.class);
        verify(users).update(isNull(), patch.capture());
        verify(users, never()).updateById(any(User.class));
        var sql = patch.getValue().getSqlSet();
        assertTrue(sql.contains("name=") && sql.contains("bio=") && sql.contains("image="));
        assertFalse(sql.contains("vip") || sql.contains("role") || sql.contains("password"));
        assertTrue(patch.getValue().getSqlSegment().contains("id"));
        verify(profiles).updateById(profile);
        assertTrue(patch.getValue().getParamNameValuePairs().containsValue("Updated name"));
        assertTrue(patch.getValue().getParamNameValuePairs().containsValue("Updated bio"));
        assertTrue(patch.getValue().getParamNameValuePairs().containsValue(image));
        assertEquals(image, profile.getAvatar());
        assertEquals("Updated name", profile.getName());
    }
}
