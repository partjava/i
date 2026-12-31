package com.partjava.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Function;
import java.util.function.Supplier;
import java.util.stream.Stream;

/**
 * Shared OpenAI-compatible SSE streaming utility for AI chat endpoints.
 */
@Slf4j
public final class AiStreamSupport {

    private static final ExecutorService STREAM_EXECUTOR = Executors.newVirtualThreadPerTaskExecutor();

    private AiStreamSupport() {}

    static String buildCompletionsUrl(String apiUrl) {
        String base = apiUrl == null ? "" : apiUrl.trim().replaceAll("/+$", "");
        return base + "/chat/completions";
    }

    static List<String> splitByCodePoints(String text, int maxCodePoints) {
        if (text == null || text.isEmpty()) return List.of();
        int step = Math.max(1, maxCodePoints);
        List<String> slices = new ArrayList<>();
        int index = 0;
        int len = text.length();
        while (index < len) {
            int nextIndex = text.offsetByCodePoints(index, Math.min(step, text.codePointCount(index, len)));
            slices.add(text.substring(index, nextIndex));
            index = nextIndex;
        }
        return slices;
    }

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
        AtomicBoolean closed = new AtomicBoolean(false);
        var upstream = new java.util.concurrent.atomic.AtomicReference<Stream<String>>();
        var pending = new java.util.concurrent.atomic.AtomicReference<CompletableFuture<HttpResponse<Stream<String>>>>();
        var lastOutput = new java.util.concurrent.atomic.AtomicLong(System.nanoTime());
        AtomicBoolean received = new AtomicBoolean();
        Runnable stop = () -> {
            closed.set(true);
            var request = pending.getAndSet(null);
            if (request != null) request.cancel(true);
            Stream<String> lines = upstream.getAndSet(null);
            if (lines != null) lines.close();
        };
        emitter.onCompletion(stop);
        emitter.onTimeout(stop);
        emitter.onError(ex -> stop.run());

        CompletableFuture.runAsync(() -> {
            if (closed.get()) return;
            // 注释帧不产生消息，响应头等待期间也能发现浏览器断开。
            Thread monitor = Thread.startVirtualThread(() -> {
                try {
                    while (!closed.get()) {
                        Thread.sleep(5000);
                        if (closed.get()) break;
                        long idle = System.nanoTime() - lastOutput.get();
                        if (idle >= Duration.ofSeconds(received.get() ? 60 : 90).toNanos()) {
                            trySendEvent(emitter, closed, "error", Map.of("message", "模型响应超时，请重试"));
                            safeComplete(emitter, closed);
                            stop.run();
                            break;
                        }
                        if (idle >= Duration.ofSeconds(5).toNanos()) {
                            emitter.send(SseEmitter.event().comment("keepalive"));
                        }
                    }
                } catch (InterruptedException interrupted) {
                    Thread.currentThread().interrupt();
                } catch (IOException | IllegalStateException disconnected) {
                    stop.run();
                }
            });
            try {
                boolean hasValidKey = apiKey != null && !apiKey.trim().isEmpty() && !apiKey.startsWith("${");
                if (!hasValidKey) {
                    handleFallbackOrError(emitter, closed, "AI 服务暂未启用，请稍后重试", onCompleteSave, fallbackSupplier);
                    return;
                }

                Map<String, Object> bodyMap = new HashMap<>();
                bodyMap.put("model", model);
                bodyMap.put("stream", true);
                bodyMap.put("messages", messages);

                HttpRequest httpRequest = HttpRequest.newBuilder()
                        .uri(URI.create(buildCompletionsUrl(apiUrl)))
                        .timeout(Duration.ofSeconds(90))
                        .header("Content-Type", "application/json")
                        .header("Authorization", "Bearer " + apiKey)
                        .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(bodyMap), StandardCharsets.UTF_8))
                        .build();

                var request = httpClient.sendAsync(httpRequest, HttpResponse.BodyHandlers.ofLines());
                pending.set(request);
                if (closed.get()) stop.run();
                HttpResponse<Stream<String>> resp = request.get();
                pending.compareAndSet(request, null);
                upstream.set(resp.body());
                if (closed.get()) { stop.run(); return; }

                if (resp.statusCode() != 200) {
                    resp.body().close();
                    log.warn("SSE 上游大模型返回异常状态码: {}", resp.statusCode());
                    handleFallbackOrError(emitter, closed, "AI 服务暂时不可用，请稍后重试", onCompleteSave, fallbackSupplier);
                    return;
                }

                StringBuilder fullText = new StringBuilder();
                try (Stream<String> lines = resp.body()) {
                    for (String line : (Iterable<String>) lines::iterator) {
                        if (closed.get()) return;
                        String chunk = extractSseDelta(objectMapper, line);
                        if (!chunk.isEmpty()) {
                            lastOutput.set(System.nanoTime());
                            received.set(true);
                            fullText.append(chunk);
                            if (!trySendEvent(emitter, closed, "token", Map.of("text", chunk))) {
                                return;
                            }
                        }
                    }
                }

                if (closed.get()) return;

                String reply = fullText.toString();
                if (reply.isBlank()) {
                    handleFallbackOrError(emitter, closed, "AI 未返回有效回复，请重试", onCompleteSave, fallbackSupplier);
                    return;
                }

                Long convId = onCompleteSave != null ? onCompleteSave.apply(reply) : null;
                if (trySendEvent(emitter, closed, "done", donePayload(reply, convId))) {
                    safeComplete(emitter, closed);
                }
            } catch (Exception e) {
                if (closed.get()) return;
                log.warn("SSE 流式对话异常", e);
                try {
                    handleFallbackOrError(emitter, closed, "AI 服务请求失败，请稍后重试", onCompleteSave, fallbackSupplier);
                } catch (Exception ignored) {
                    safeCompleteWithError(emitter, closed, e);
                }
            } finally {
                monitor.interrupt();
                stop.run();
            }
        }, STREAM_EXECUTOR);

        return emitter;
    }

    private static boolean trySendEvent(SseEmitter emitter, AtomicBoolean closed, String eventName, Object data) {
        if (closed.get()) return false;
        try {
            emitter.send(SseEmitter.event().name(eventName).data(data));
            return true;
        } catch (IOException | IllegalStateException ex) {
            closed.set(true);
            return false;
        }
    }

    private static void safeComplete(SseEmitter emitter, AtomicBoolean closed) {
        if (closed.compareAndSet(false, true)) {
            try {
                emitter.complete();
            } catch (Exception ignored) {
            }
        }
    }

    private static void safeCompleteWithError(SseEmitter emitter, AtomicBoolean closed, Exception e) {
        if (closed.compareAndSet(false, true)) {
            try {
                emitter.completeWithError(e);
            } catch (Exception ignored) {
            }
        }
    }

    private static void handleFallbackOrError(
            SseEmitter emitter,
            AtomicBoolean closed,
            String errorMsg,
            Function<String, Long> onCompleteSave,
            Supplier<String> fallbackSupplier) {
        if (closed.get()) return;
        if (fallbackSupplier != null) {
            String fallback = fallbackSupplier.get();
            if (fallback != null && !fallback.isBlank()) {
                for (String slice : splitByCodePoints(fallback, 6)) {
                    if (!trySendEvent(emitter, closed, "token", Map.of("text", slice))) {
                        return;
                    }
                }
                if (closed.get()) return;
                Long convId = onCompleteSave != null ? onCompleteSave.apply(fallback) : null;
                if (trySendEvent(emitter, closed, "done", donePayload(fallback, convId))) {
                    safeComplete(emitter, closed);
                }
                return;
            }
        }
        if (trySendEvent(emitter, closed, "error", Map.of("message", errorMsg))) {
            safeComplete(emitter, closed);
        }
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
