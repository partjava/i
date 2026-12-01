package com.partjava.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.function.Function;
import java.util.function.Supplier;
import java.util.stream.Stream;

/**
 * Shared OpenAI-compatible SSE streaming utility for AI chat endpoints.
 */
@Slf4j
public final class AiStreamSupport {

    private AiStreamSupport() {}

    static String extractSseDelta(ObjectMapper mapper, String rawLine) {
        if (rawLine == null) return "";
        String line = rawLine.trim();
        if (!line.startsWith("data:")) return "";
        String payload = line.substring(5).trim();
        if (payload.isEmpty() || "[DONE]".equals(payload)) return "";
        try {
            JsonNode root = mapper.readTree(payload);
            JsonNode delta = root.path("choices").path(0).path("delta");
            if (delta.hasNonNull("content")) {
                return delta.get("content").asText("");
            }
        } catch (Exception ignored) {
            // Skip malformed or partial keep-alive SSE payloads
        }
        return "";
    }

    static SseEmitter createEmitter(HttpServletResponse response) {
        response.setHeader("X-Accel-Buffering", "no");
        response.setHeader("Cache-Control", "no-cache, no-transform");
        return new SseEmitter(120_000L);
    }

    static SseEmitter streamCompletion(
            HttpServletResponse servletResponse,
            HttpClient httpClient,
            ObjectMapper objectMapper,
            String apiUrl,
            String apiKey,
            String model,
            List<Map<String, String>> messages,
            Function<String, Long> onCompleteSave,
            Supplier<String> fallbackSupplier) {

        SseEmitter emitter = createEmitter(servletResponse);

        CompletableFuture.runAsync(() -> {
            try {
                boolean hasValidKey = apiKey != null && !apiKey.trim().isEmpty() && !apiKey.startsWith("${");
                if (!hasValidKey) {
                    handleFallbackOrError(emitter, "AI 服务暂未启用，请稍后重试", onCompleteSave, fallbackSupplier);
                    return;
                }

                Map<String, Object> bodyMap = new HashMap<>();
                bodyMap.put("model", model);
                bodyMap.put("stream", true);
                bodyMap.put("messages", messages);

                HttpRequest httpRequest = HttpRequest.newBuilder()
                        .uri(URI.create(apiUrl + "/chat/completions"))
                        .timeout(Duration.ofSeconds(90))
                        .header("Content-Type", "application/json")
                        .header("Authorization", "Bearer " + apiKey)
                        .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(bodyMap), StandardCharsets.UTF_8))
                        .build();

                HttpResponse<Stream<String>> resp = httpClient.send(
                        httpRequest, HttpResponse.BodyHandlers.ofLines());

                if (resp.statusCode() != 200) {
                    log.warn("SSE 上游大模型返回异常状态码: {}", resp.statusCode());
                    handleFallbackOrError(emitter, "AI 服务暂时不可用，请稍后重试", onCompleteSave, fallbackSupplier);
                    return;
                }

                StringBuilder fullText = new StringBuilder();
                try (Stream<String> lines = resp.body()) {
                    for (String line : (Iterable<String>) lines::iterator) {
                        String chunk = extractSseDelta(objectMapper, line);
                        if (!chunk.isEmpty()) {
                            fullText.append(chunk);
                            emitter.send(SseEmitter.event().name("token").data(Map.of("text", chunk)));
                        }
                    }
                }

                String reply = fullText.toString();
                if (reply.isBlank()) {
                    handleFallbackOrError(emitter, "AI 未返回有效回复，请重试", onCompleteSave, fallbackSupplier);
                    return;
                }

                Long convId = onCompleteSave != null ? onCompleteSave.apply(reply) : null;
                emitter.send(SseEmitter.event().name("done").data(donePayload(reply, convId)));
                emitter.complete();
            } catch (Exception e) {
                log.warn("SSE 流式对话异常", e);
                try {
                    handleFallbackOrError(emitter, "AI 服务请求失败，请稍后重试", onCompleteSave, fallbackSupplier);
                } catch (Exception ignored) {
                    emitter.completeWithError(e);
                }
            }
        });

        return emitter;
    }

    private static void handleFallbackOrError(
            SseEmitter emitter,
            String errorMsg,
            Function<String, Long> onCompleteSave,
            Supplier<String> fallbackSupplier) throws Exception {
        if (fallbackSupplier != null) {
            String fallback = fallbackSupplier.get();
            if (fallback != null && !fallback.isBlank()) {
                for (int i = 0; i < fallback.length(); i += 6) {
                    String slice = fallback.substring(i, Math.min(fallback.length(), i + 6));
                    emitter.send(SseEmitter.event().name("token").data(Map.of("text", slice)));
                }
                Long convId = onCompleteSave != null ? onCompleteSave.apply(fallback) : null;
                emitter.send(SseEmitter.event().name("done").data(donePayload(fallback, convId)));
                emitter.complete();
                return;
            }
        }
        emitter.send(SseEmitter.event().name("error").data(Map.of("message", errorMsg)));
        emitter.complete();
    }

    private static Map<String, Object> donePayload(String reply, Long convId) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("reply", reply);
        if (convId != null && convId > 0) {
            payload.put("conversationId", convId);
        }
        return payload;
    }
}
