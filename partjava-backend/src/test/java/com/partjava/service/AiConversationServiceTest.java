package com.partjava.service;
import com.partjava.entity.AiConversation;
import com.partjava.repository.AiConversationMapper;
import com.partjava.repository.AiMessageMapper;
import com.partjava.service.impl.AiConversationServiceImpl;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;
class AiConversationServiceTest {
 @Test void otherAccountsCannotReadOrAppendMessages() {
  var conversations=mock(AiConversationMapper.class);var messages=mock(AiMessageMapper.class);
  when(conversations.selectById(4L)).thenReturn(AiConversation.builder().id(4L).userId(7L).build());
  var service=new AiConversationServiceImpl(conversations,messages);
  assertThrows(IllegalArgumentException.class,()->service.getConversationMessages(8L,4L));
  assertThrows(IllegalArgumentException.class,()->service.saveDialog(8L,4L,"问题","回答"));verifyNoInteractions(messages);
 }
 @Test void ownerCanRestoreAndContinueConversation() {
  var conversations=mock(AiConversationMapper.class);var messages=mock(AiMessageMapper.class);
  var conversation=AiConversation.builder().id(4L).userId(7L).title("新对话").build();when(conversations.selectById(4L)).thenReturn(conversation);
  var service=new AiConversationServiceImpl(conversations,messages);
  service.getConversationMessages(7L,4L);verify(messages).selectList(any());
  service.saveDialog(7L,4L,"新的问题","新的回答");
  verify(messages,times(2)).insert(any(com.partjava.entity.AiMessage.class));verify(conversations).updateById(conversation);assertEquals("新的问题",conversation.getTitle());
 }
 @Test void ownerCanRenameAndDeleteConversationWhileOthersAreBlocked() {
  var conversations=mock(AiConversationMapper.class);var messages=mock(AiMessageMapper.class);
  var conv=AiConversation.builder().id(9L).userId(7L).title("原标题").build();
  when(conversations.selectById(9L)).thenReturn(conv);
  var service=new AiConversationServiceImpl(conversations,messages);
  assertThrows(IllegalArgumentException.class,()->service.renameConversation(8L,9L,"恶意改名"));
  assertThrows(IllegalArgumentException.class,()->service.deleteConversation(8L,9L));
  String renamed=service.renameConversation(7L,9L,"  算法复习记录  ");
  assertEquals("算法复习记录",renamed);
  verify(conversations).updateById(conv);
  service.deleteConversation(7L,9L);
  verify(messages).delete(any());
  verify(conversations).deleteById(9L);
 }
}
