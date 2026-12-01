package com.partjava.service;

import com.partjava.repository.LearningStatMapper;
import com.partjava.repository.StudyProgressMapper;
import com.partjava.repository.StudySessionMapper;
import com.partjava.service.impl.StudyServiceImpl;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class StudyMasteryTest {

    private StudyServiceImpl createService(JdbcTemplate jdbcTemplate) {
        return new StudyServiceImpl(
                mock(StudySessionMapper.class),
                mock(LearningStatMapper.class),
                mock(StudyProgressMapper.class),
                mock(ApplicationEventPublisher.class),
                jdbcTemplate
        );
    }

    @Test
    void rejectsInvalidNodeIdOrStatus() {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        StudyServiceImpl service = createService(jdbcTemplate);

        assertThrows(IllegalArgumentException.class, () -> service.upsertKnowledgeMastery(null, "subj_Java", "mastered"));
        assertThrows(IllegalArgumentException.class, () -> service.upsertKnowledgeMastery(1, "   ", "mastered"));
        assertThrows(IllegalArgumentException.class, () -> service.upsertKnowledgeMastery(1, "a".repeat(121), "mastered"));
        assertThrows(IllegalArgumentException.class, () -> service.upsertKnowledgeMastery(1, "subj_Java", "expert"));
        verifyNoInteractions(jdbcTemplate);
    }

    @Test
    void readsAndUpsertsKnowledgeMasteryViaJdbcTemplate() {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        when(jdbcTemplate.queryForList(anyString(), eq(7))).thenReturn(List.of(
                Map.of("node_id", "subj_Java", "status", "mastered"),
                Map.of("node_id", "curve2_rag", "status", "learning"),
                Map.of("node_id", "ignored_bad", "status", "unknown")
        ));

        StudyServiceImpl service = createService(jdbcTemplate);
        Map<String, String> mastery = service.getKnowledgeMastery(7);
        assertEquals(Map.of("subj_Java", "mastered", "curve2_rag", "learning"), mastery);
        assertTrue(service.getKnowledgeMastery(null).isEmpty());

        service.upsertKnowledgeMastery(7, "  curve2_mcp  ", "mastered");
        verify(jdbcTemplate, times(1)).update(
                contains("ON DUPLICATE KEY UPDATE"),
                eq(7),
                eq("curve2_mcp"),
                eq("mastered")
        );
    }
}
