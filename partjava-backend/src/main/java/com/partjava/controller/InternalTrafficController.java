package com.partjava.controller;

import com.partjava.service.TrafficMonitorService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * 仅供同机 Next.js Middleware 拉取当前生效的封禁 IP 集合。
 * 强制校验来源为本地回环且不带 X-Forwarded-For 代理头。
 */
@RestController
@RequestMapping("/internal/traffic")
public class InternalTrafficController {

    private final TrafficMonitorService trafficMonitorService;

    public InternalTrafficController(TrafficMonitorService trafficMonitorService) {
        this.trafficMonitorService = trafficMonitorService;
    }

    @GetMapping("/blocked-ips")
    public ResponseEntity<Map<String, Object>> getBlockedIps(HttpServletRequest request) {
        String remoteAddr = request.getRemoteAddr();
        String xff = request.getHeader("X-Forwarded-For");
        if (!trafficMonitorService.isLoopbackIp(remoteAddr) || (xff != null && !xff.isBlank())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(Map.of("ips", trafficMonitorService.getActiveBlockedIps()));
    }
}
