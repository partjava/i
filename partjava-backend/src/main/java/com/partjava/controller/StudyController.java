package com.partjava.controller;

import com.partjava.common.api.ApiResponse;
import com.partjava.entity.StudyProgress;
import com.partjava.service.StudyService;
import lombok.Data;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/study")
public class StudyController {

    private final StudyService studyService;

    public StudyController(StudyService studyService) {
        this.studyService = studyService;
    }

    private Integer getUserIdOrFallback(Integer userId) {
        if (userId == null) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.UNAUTHORIZED);
        }
        return userId;
    }

    /**
     * 学员同步并打卡计时今日学习总时长
     */
    @PostMapping("/sync-time")
    public ApiResponse<Void> syncTime(
            @RequestAttribute(value = "userId", required = false) Integer userId,
            @RequestBody SyncTimeReq req) {
        if (req.getTime() == null || req.getTime() <= 0) {
            throw new IllegalArgumentException("打卡学习时长必须大于 0 秒");
        }
        Integer activeUserId = getUserIdOrFallback(userId);
        studyService.syncStudyTime(
                activeUserId,
                req.getTime(),
                req.getCategory(),
                req.getTechnology(),
                req.getActivity(), req.getRequestId(), req.getDay(), req.getSeconds()
        );
        return ApiResponse.success(null);
    }

    /**
     * 上报并修改静态页面阅读完成状态
     */
    @PostMapping("/progress")
    public ApiResponse<Void> updateProgress(
            @RequestAttribute(value = "userId", required = false) Integer userId,
            @RequestBody UpdateProgressReq req) {
        if (req.getPagePath() == null || req.getPagePath().trim().isEmpty()) {
            throw new IllegalArgumentException("阅读页面 pagePath 不能为空");
        }
        Integer activeUserId = getUserIdOrFallback(userId);
        studyService.updatePageProgress(activeUserId, req.getPagePath(), req.isCompleted());
        return ApiResponse.success(null);
    }

    /**
     * 获取当前学员的学习统计数据（供 Profile 页面用）
     */
    @GetMapping("/stats")
    public ApiResponse<Map<String, Object>> getStudyStats(
            @RequestAttribute(value = "userId", required = false) Integer userId) {
        if (userId == null) {
            return ApiResponse.success(Map.of(
                    "totalStudyTime", 0,
                    "todayStudyTime", 0,
                    "completedPages", 0,
                    "streak", 0
            ));
        }
        Map<String, Object> stats = studyService.getUserStudyStats(userId);
        return ApiResponse.success(stats);
    }

    /**
     * 获取当前登录学员已保存的所有页面阅读进度列表
     */
    @GetMapping("/progress")
    public ApiResponse<List<StudyProgress>> getProgressList(
            @RequestAttribute(value = "userId", required = false) Integer userId) {
        if (userId == null) {
            return ApiResponse.success(List.of());
        }
        List<StudyProgress> list = studyService.getPageProgressList(userId);
        return ApiResponse.success(list);
    }

    /**
     * 获取当前登录学员的知识图谱节点掌握度映射
     */
    @GetMapping("/mastery")
    public ApiResponse<Map<String, String>> getKnowledgeMastery(
            @RequestAttribute(value = "userId", required = false) Integer userId) {
        if (userId == null) {
            return ApiResponse.success(Map.of());
        }
        return ApiResponse.success(studyService.getKnowledgeMastery(userId));
    }

    /**
     * 同步更新当前登录学员的知识图谱节点掌握度
     */
    @PutMapping("/mastery")
    public ApiResponse<Map<String, String>> upsertKnowledgeMastery(
            @RequestAttribute(value = "userId", required = false) Integer userId,
            @RequestBody MasteryReq req) {
        if (userId == null) {
            throw new AccessDeniedException("请登录后同步掌握度");
        }
        if (req == null) {
            throw new IllegalArgumentException("请求体不能为空");
        }
        studyService.upsertKnowledgeMastery(userId, req.getNodeId(), req.getStatus());
        return ApiResponse.success(Map.of(
                "nodeId", req.getNodeId().trim(),
                "status", req.getStatus().trim()
        ));
    }

    @Data
    public static class MasteryReq {
        private String nodeId;
        private String status;
    }

    @Data
    public static class SyncTimeReq {
        private String requestId;
        private int[] seconds;
        private java.time.LocalDate day;
        private Integer time; // 计时打卡时长 (秒)
        private String category;
        private String technology;
        private String activity;
    }

    @Data
    public static class UpdateProgressReq {
        private String pagePath;
        private boolean completed;
    }
}
