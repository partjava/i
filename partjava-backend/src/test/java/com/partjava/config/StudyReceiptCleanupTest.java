package com.partjava.config;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.mockito.Mockito.*;

class StudyReceiptCleanupTest {
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);

    @Test
    void stopsAfterPartialBatch() {
        when(jdbc.update(StudyReceiptCleanup.DELETE_BATCH)).thenReturn(1000, 1000, 3);
        StudyReceiptCleanup.clean(jdbc, System.nanoTime());
        verify(jdbc, times(3)).update(StudyReceiptCleanup.DELETE_BATCH);
    }

    @Test
    void limitsBacklogWork() {
        when(jdbc.update(StudyReceiptCleanup.DELETE_BATCH)).thenReturn(1000);
        StudyReceiptCleanup.clean(jdbc, System.nanoTime());
        verify(jdbc, times(100)).update(StudyReceiptCleanup.DELETE_BATCH);
    }

    @Test
    void disabledOnReadOnlyDataSource() {
        new ApplicationContextRunner().withUserConfiguration(StudyReceiptCleanup.class)
                .withPropertyValues("spring.datasource.hikari.read-only=true")
                .run(context -> org.assertj.core.api.Assertions.assertThat(context)
                        .doesNotHaveBean(StudyReceiptCleanup.class));
    }
}
