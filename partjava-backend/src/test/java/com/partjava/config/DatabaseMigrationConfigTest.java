package com.partjava.config;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

class DatabaseMigrationConfigTest {
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final ApplicationContextRunner context = new ApplicationContextRunner()
            .withBean(JdbcTemplate.class, () -> jdbc)
            .withUserConfiguration(DatabaseMigrationConfig.class);

    @Test
    void readOnlyStartupDoesNotExecuteMigrationOrSeedAccounts() {
        context.withPropertyValues("spring.datasource.hikari.read-only=true").run(ctx -> {
            assertThat(ctx).hasSingleBean(DatabaseMigrationConfig.class);
            verify(jdbc).afterPropertiesSet();
            verifyNoMoreInteractions(jdbc);
        });
    }

    @Test
    void defaultStartupStillRunsMigrations() {
        context.run(ctx -> {
            assertThat(ctx).hasSingleBean(DatabaseMigrationConfig.class);
            verify(jdbc).execute(startsWith("CREATE TABLE IF NOT EXISTS challenge_quizzes "));
        });
    }
}
