package com.partjava.service;

import com.partjava.dto.response.ConversationResp;
import com.partjava.entity.AiMessage;

import java.util.List;

public interface AiConversationService {

    // 1. 获取某个用户的所有对话列表（含首条消息预览）
    List<ConversationResp> getUserConversations(Long userId);

    // 2. 创建新对话会话，返回生成的自增 ID
    Long createConversation(Long userId);

    // 3. 获取某个对话下的所有消息链（内置越权检测）
    List<AiMessage> getConversationMessages(Long userId, Long convId, Long beforeId);

    default List<AiMessage> getConversationMessages(Long userId, Long convId) {
        var newest = getConversationMessages(userId, convId, null);
        var result = new java.util.ArrayList<>(newest.subList(0, Math.min(40, newest.size())));
        java.util.Collections.reverse(result);
        return result;
    }

    // 4. 保存单轮对话消息流（写入 user 及 assistant，并自动截取前 20 字热更新标题）
    void saveDialog(Long userId, Long convId, String userMsg, String assistantMsg);

    // 5. 重命名会话标题（带所有权校验）
    String renameConversation(Long userId, Long convId, String newTitle);

    // 6. 删除会话及其全部消息（带所有权校验）
    void deleteConversation(Long userId, Long convId);
}
