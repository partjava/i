package com.partjava.service;

import com.partjava.entity.StudyProgress;
import java.util.List;
import java.util.Map;

public interface StudyService {
    /**
     * 同步并打卡计学员的学习时长与积分
     *
     * @param userId      学员用户ID
     * @param studyTime   本次学习打卡时间 (秒)
     * @param category    大类
     * @param technology  技术分类
     * @param activity    动态描述
     */
    void syncStudyTime(Integer userId, Integer studyTime, String category, String technology, String activity, String requestId, java.time.LocalDate day, int[] seconds);

    @org.springframework.transaction.annotation.Transactional
    default void syncStudyTime(Integer userId, Integer time, String category, String technology, String activity,
                               String requestId, java.time.LocalDate day) {
        syncStudyTime(userId, time, category, technology, activity, requestId, day, null);
    }

    /**
     * 记录静态页面阅读进度状态
     */
    void updatePageProgress(Integer userId, String pagePath, boolean completed);

    /**
     * 拉取该学员已记录的所有页面学习进度列表
     */
    List<StudyProgress> getPageProgressList(Integer userId);

    Map<String, Object> getUserStudyStats(Integer userId);

    Map<String, String> getKnowledgeMastery(Integer userId);

    void upsertKnowledgeMastery(Integer userId, String nodeId, String status);
}
