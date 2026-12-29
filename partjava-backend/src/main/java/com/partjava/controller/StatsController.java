package com.partjava.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.partjava.common.api.ApiResponse;
import com.partjava.entity.Challenge;
import com.partjava.entity.Note;
import com.partjava.repository.ChallengeMapper;
import com.partjava.repository.NoteMapper;
import com.partjava.repository.UserMapper;
import com.partjava.service.TrafficMonitorService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/stats")
public class StatsController {

    private final UserMapper userMapper;
    private final NoteMapper noteMapper;
    private final ChallengeMapper challengeMapper;
    private final JdbcTemplate jdbcTemplate;
    private final TrafficMonitorService trafficMonitorService;

    public StatsController(
            UserMapper userMapper,
            NoteMapper noteMapper,
            ChallengeMapper challengeMapper,
            JdbcTemplate jdbcTemplate,
            TrafficMonitorService trafficMonitorService
    ) {
        this.userMapper = userMapper;
        this.noteMapper = noteMapper;
        this.challengeMapper = challengeMapper;
        this.jdbcTemplate = jdbcTemplate;
        this.trafficMonitorService = trafficMonitorService;
    }

    @GetMapping("/platform")
    public ApiResponse<Map<String, Object>> getPlatformStats() {
        Map<String, Object> result = new HashMap<>();
        result.put("users", userMapper.selectCount(null));
        result.put("notes", noteMapper.selectCount(null));
        result.put("publicNotes", noteMapper.selectCount(new LambdaQueryWrapper<Note>().eq(Note::getIsPublic, true)));
        result.put("challenges", challengeMapper.selectCount(new LambdaQueryWrapper<Challenge>().eq(Challenge::getStatus, "published")));
        // 平台总学习时长（秒）：单条超过 24h 的记录视为计数器 bug，按 0 计
        Long totalStudyTime = jdbcTemplate.queryForObject(
            "SELECT COALESCE(SUM(CASE WHEN study_time > 86400 THEN 0 ELSE study_time END), 0) FROM study_sessions",
            Long.class
        );
        result.put("totalStudyTime", totalStudyTime == null ? 0L : totalStudyTime);
        return ApiResponse.success(result);
    }

    /** 轻量页面访问信标（兼容未登录与已登录访客） */
    @PostMapping("/visit")
    public ResponseEntity<ApiResponse<Map<String, Object>>> recordVisit(
            @RequestBody(required = false) Map<String, Object> body,
            HttpServletRequest request
    ) {
        String clientIp = trafficMonitorService.extractClientIp(request);
        if (trafficMonitorService.isBlocked(clientIp)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(ApiResponse.error("当前 IP 已被限制访问"));
        }
        String rawPath = body != null && body.get("path") != null ? String.valueOf(body.get("path")).trim() : "/";
        if (!rawPath.startsWith("/") || rawPath.startsWith("/admin") || rawPath.startsWith("/api")) {
            return ResponseEntity.ok(ApiResponse.success(Map.of("ok", true, "skipped", true)));
        }
        if (rawPath.length() > 255) {
            rawPath = rawPath.substring(0, 255);
        }
        String referer = body != null && body.get("referer") != null
                ? String.valueOf(body.get("referer")).trim()
                : "";
        if (referer.isEmpty()) {
            String headerRef = request.getHeader("Referer");
            referer = headerRef == null ? "" : headerRef;
        }
        String visitorId = body != null && body.get("visitorId") != null
                ? String.valueOf(body.get("visitorId")).trim()
                : "";
        String device = body != null && body.get("device") != null
                ? String.valueOf(body.get("device")).trim()
                : "";
        Object userAttr = request.getAttribute("userId");
        Integer userId = (userAttr instanceof Integer id) ? id : null;
        trafficMonitorService.recordPageVisit(
                clientIp,
                rawPath,
                userId,
                visitorId,
                device,
                request.getHeader("User-Agent"),
                referer
        );
        return ResponseEntity.ok(ApiResponse.success(Map.of("ok", true)));
    }
}
