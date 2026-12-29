package com.partjava.controller.admin;

import com.partjava.common.api.ApiResponse;
import com.partjava.service.TrafficMonitorService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/traffic")
public class AdminTrafficController {

    private final TrafficMonitorService trafficMonitorService;
    private final AdminStatsController adminStatsController;

    public AdminTrafficController(
            TrafficMonitorService trafficMonitorService,
            AdminStatsController adminStatsController
    ) {
        this.trafficMonitorService = trafficMonitorService;
        this.adminStatsController = adminStatsController;
    }

    @GetMapping("/overview")
    public ApiResponse<Map<String, Object>> getOverview(
            @RequestParam(defaultValue = "7") int days,
            @RequestParam(defaultValue = "all") String filter,
            @RequestParam(defaultValue = "") String keyword
    ) {
        return ApiResponse.success(trafficMonitorService.getOverview(days, filter, keyword));
    }

    @GetMapping("/blocked-ips")
    public ApiResponse<List<Map<String, Object>>> listBlockedIps() {
        return ApiResponse.success(trafficMonitorService.listBlockedIps());
    }

    @PostMapping("/blocked-ips")
    public ResponseEntity<ApiResponse<Map<String, Object>>> banIp(@RequestBody Map<String, Object> body) {
        String ip = body.get("ip") != null ? String.valueOf(body.get("ip")).trim() : "";
        String reason = body.get("reason") != null ? String.valueOf(body.get("reason")).trim() : "";
        Integer durationHours = null;
        Object rawDuration = body.get("durationHours");
        if (rawDuration instanceof Number n) {
            int val = n.intValue();
            durationHours = val > 0 ? val : null;
        } else if (rawDuration != null) {
            String s = String.valueOf(rawDuration).trim();
            if (!s.isEmpty()) {
                try {
                    int val = Integer.parseInt(s);
                    durationHours = val > 0 ? val : null;
                } catch (NumberFormatException ignored) {
                }
            }
        }

        String operator = "";
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getName() != null && !"anonymousUser".equals(auth.getName())) {
            operator = auth.getName();
        }

        try {
            Map<String, Object> saved = trafficMonitorService.banIp(ip, reason, durationHours, operator);
            String durationLabel = durationHours == null ? "永久" : (durationHours + "h");
            adminStatsController.recordAuditLog(
                    "WARN",
                    "封禁 IP: " + saved.get("ip") + "（" + durationLabel + (reason.isEmpty() ? "" : "，" + reason) + "）"
            );
            return ResponseEntity.ok(ApiResponse.success(saved));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(e.getMessage()));
        }
    }

    @DeleteMapping("/blocked-ips/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> unbanIp(@PathVariable Long id) {
        try {
            String removedIp = trafficMonitorService.unbanIp(id);
            if (removedIp == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error("未找到对应的封禁记录"));
            }
            adminStatsController.recordAuditLog("INFO", "解封 IP: " + removedIp);
            return ResponseEntity.ok(ApiResponse.success(Map.of("ok", true, "ip", removedIp)));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error(e.getMessage()));
        }
    }
}
