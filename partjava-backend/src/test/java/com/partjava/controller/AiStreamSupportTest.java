package com.partjava.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class AiStreamSupportTest {

    @Test
    void buildCompletionsUrlNormalizesTrailingSlashes() {
        assertEquals("https://api.deepseek.com/v1/chat/completions",
                AiStreamSupport.buildCompletionsUrl("https://api.deepseek.com/v1"));
        assertEquals("https://api.deepseek.com/v1/chat/completions",
                AiStreamSupport.buildCompletionsUrl("https://api.deepseek.com/v1/"));
        assertEquals("https://api.deepseek.com/v1/chat/completions",
                AiStreamSupport.buildCompletionsUrl("  https://api.deepseek.com/v1///  "));
    }

    @Test
    void splitByCodePointsPreservesEmojiSurrogatePairs() {
        String text = "🐾你好🚀世界✨测试";
        List<String> slices = AiStreamSupport.splitByCodePoints(text, 3);
        assertEquals(List.of("🐾你好", "🚀世界", "✨测试"), slices);
        assertEquals(text, String.join("", slices));
        for (String slice : slices) {
            for (int i = 0; i < slice.length(); i++) {
                char ch = slice.charAt(i);
                if (Character.isHighSurrogate(ch)) {
                    assertTrue(i + 1 < slice.length() && Character.isLowSurrogate(slice.charAt(i + 1)));
                    i++;
                } else {
                    assertFalse(Character.isLowSurrogate(ch));
                }
            }
        }
        assertTrue(AiStreamSupport.splitByCodePoints("", 6).isEmpty());
    }

    @Test
    void extractSseDeltaParsesValidDeltaAndIgnoresKeepAliveOrDone() {
        ObjectMapper mapper = new ObjectMapper();
        assertEquals("Hello", AiStreamSupport.extractSseDelta(
                mapper, "data: {\"choices\":[{\"delta\":{\"content\":\"Hello\"}}]}"));
        assertEquals("", AiStreamSupport.extractSseDelta(mapper, "data: [DONE]"));
        assertEquals("", AiStreamSupport.extractSseDelta(mapper, ": keep-alive"));
        assertEquals("", AiStreamSupport.extractSseDelta(mapper, "data: {invalid-json"));
        assertEquals("", AiStreamSupport.extractSseDelta(mapper, null));
    }
}
