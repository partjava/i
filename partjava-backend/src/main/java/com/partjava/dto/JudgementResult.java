package com.partjava.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class JudgementResult {
    public JudgementResult(String status, String message, long runtimeMs) {
        this.status = status;
        this.message = message;
        this.runtimeMs = runtimeMs;
    }

    @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL)
    private Boolean settlementSaved;
    private String status;      // ACCEPTED, EXECUTED, WRONG_ANSWER, COMPILE_ERROR, TIME_LIMIT_EXCEEDED, OUTPUT_LIMIT_EXCEEDED, RUNTIME_ERROR, SERVICE_UNAVAILABLE, SYSTEM_BUSY, SYSTEM_ERROR
    private String message;     // 报错信息或者测试结果日志
    private long runtimeMs;     // 代码运行耗时(毫秒)
}
