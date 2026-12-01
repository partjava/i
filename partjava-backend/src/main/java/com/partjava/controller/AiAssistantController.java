package com.partjava.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.partjava.common.api.ApiResponse;
import com.partjava.entity.AiConversation;
import com.partjava.entity.AiMessage;
import com.partjava.repository.AiConversationMapper;
import com.partjava.repository.AiMessageMapper;
import jakarta.servlet.http.HttpServletResponse;
import lombok.Data;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/ai")
public class AiAssistantController {

    private final AiMessageMapper aiMessageMapper;
    private final AiConversationMapper aiConversationMapper;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Value("${ai.api-key:}")
    private String apiKey;

    @Value("${ai.api-url:https://api.deepseek.com/v1}")
    private String apiUrl;

    @Value("${ai.model:deepseek-flash}")
    private String aiModel;

    @Autowired
    public AiAssistantController(AiMessageMapper aiMessageMapper, AiConversationMapper aiConversationMapper) {
        this.aiMessageMapper = aiMessageMapper;
        this.aiConversationMapper = aiConversationMapper;
    }

    @PostMapping("/assistant")
    public ApiResponse<AssistantResp> assistant(
            @RequestAttribute(value = "userId", required = false) Integer authUserId,
            @RequestBody AssistantReq req) {
        String rawQuestion = req.getQuestion() != null ? req.getQuestion() : req.getPrompt();
        if (rawQuestion == null || rawQuestion.trim().isEmpty()) {
            throw new IllegalArgumentException("Question cannot be empty");
        }
        String question = rawQuestion.trim();

        String answer = shouldUseMock()
                ? mockAnswer(question)
                : requestModel(question, req.getPageContext(), req.getHistory());

        Long convId = req.getConversationId();
        if (authUserId != null) {
            convId = persistConversation(Long.valueOf(authUserId), convId, question, answer);
        }

        AssistantResp resp = new AssistantResp();
        resp.setAnswer(answer);
        resp.setConversationId(convId);
        resp.setContentBlocks(new ArrayList<>());
        return ApiResponse.success(resp);
    }

    @PostMapping(value = "/assistant/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter assistantStream(
            @RequestAttribute(value = "userId", required = false) Integer authUserId,
            @RequestBody AssistantReq req,
            HttpServletResponse response) {
        String rawQuestion = req.getQuestion() != null ? req.getQuestion() : req.getPrompt();
        if (rawQuestion == null || rawQuestion.trim().isEmpty()) {
            throw new IllegalArgumentException("Question cannot be empty");
        }
        String question = rawQuestion.trim();
        Long requestedConvId = req.getConversationId();
        List<Map<String, String>> messages = AiChatController.buildMessages(question, req.getPageContext(), req.getHistory());

        return AiStreamSupport.streamCompletion(
                response,
                httpClient,
                objectMapper,
                apiUrl,
                apiKey,
                aiModel,
                messages,
                answer -> authUserId != null
                        ? persistConversation(Long.valueOf(authUserId), requestedConvId, question, answer)
                        : requestedConvId,
                () -> mockAnswer(question)
        );
    }

    private boolean shouldUseMock() {
        return apiKey == null || apiKey.trim().isEmpty() || apiKey.startsWith("${");
    }

    private String requestModel(String question, String pageContext, List<Map<String, String>> history) {
        try {
            Map<String, Object> bodyMap = new HashMap<>();
            bodyMap.put("model", aiModel);
            bodyMap.put("stream", false);
            bodyMap.put("messages", AiChatController.buildMessages(question, pageContext, history));

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(AiStreamSupport.buildCompletionsUrl(apiUrl)))
                    .timeout(Duration.ofSeconds(45))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(bodyMap), StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() != 200) {
                log.warn("AI assistant request failed with status {}", response.statusCode());
                return mockAnswer(question);
            }
            JsonNode node = objectMapper.readTree(response.body());
            String content = node.path("choices").path(0).path("message").path("content").asText("");
            return content.isBlank() ? mockAnswer(question) : content;
        } catch (Exception e) {
            log.warn("AI assistant request failed, falling back to mock response", e);
            return mockAnswer(question);
        }
    }

    /**
     * Persist user + assistant messages when authenticated; auto-create conversation if needed.
     */
    private Long persistConversation(Long userId, Long requestedConvId, String question, String assistantReply) {
        try {
            LocalDateTime now = LocalDateTime.now();
            AiConversation conv = null;
            if (requestedConvId != null && requestedConvId > 0) {
                AiConversation existing = aiConversationMapper.selectById(requestedConvId);
                if (existing != null && userId.equals(existing.getUserId())) {
                    conv = existing;
                } else {
                    log.warn("AI assistant rejected non-owned conversationId: convId={}, userId={}", requestedConvId, userId);
                }
            }
            if (conv == null) {
                String title = question.length() > 40 ? question.substring(0, 40) + "..." : question;
                conv = AiConversation.builder()
                        .userId(userId)
                        .title(title)
                        .createdAt(now)
                        .updatedAt(now)
                        .build();
                aiConversationMapper.insert(conv);
            } else if ("新对话".equals(conv.getTitle())) {
                String title = question.length() > 40 ? question.substring(0, 40) + "..." : question;
                conv.setTitle(title);
            }

            Long convId = conv.getId();
            aiMessageMapper.insert(AiMessage.builder()
                    .conversationId(convId)
                    .role("user")
                    .content(question)
                    .createdAt(now)
                    .build());
            aiMessageMapper.insert(AiMessage.builder()
                    .conversationId(convId)
                    .role("assistant")
                    .content(assistantReply)
                    .createdAt(LocalDateTime.now())
                    .build());
            conv.setUpdatedAt(LocalDateTime.now());
            aiConversationMapper.updateById(conv);
            return convId;
        } catch (Exception e) {
            log.error("持久化 AI 助手会话失败", e);
            return requestedConvId;
        }
    }

    private String mockAnswer(String question) {
        return "你好，我是「禾硙（Unolgy）」AI 编程助手。当前暂未检测到可用的模型 API 密钥或上游模型暂时不可用，请稍后重试。你刚才提问的是：" + question;
    }

    @Data
    public static class AssistantReq {
        private String question;
        private String prompt;
        private Long conversationId;
        private Long userId;
        private List<Map<String, String>> history;
        private String pageContext;
    }

    @Data
    public static class AssistantResp {
        private String answer;
        private Long conversationId;
        private List<Map<String, Object>> contentBlocks;
    }
}
