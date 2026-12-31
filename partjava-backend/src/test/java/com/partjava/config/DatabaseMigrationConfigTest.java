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
            verify(jdbc, never()).execute(startsWith("ALTER TABLE users MODIFY COLUMN vip"));
            verify(jdbc).execute(startsWith("CREATE TABLE IF NOT EXISTS challenge_quizzes "));
            assertThat(mockingDetails(jdbc).getInvocations())
                    .flatExtracting(call -> java.util.Arrays.asList(call.getArguments()))
                    .filteredOn(String.class::isInstance)
                    .noneMatch(sql -> sql.toString().toLowerCase(java.util.Locale.ROOT)
                            .matches("(?s).*\\b(update|insert into|delete from)\\s+`?users`?\\s+.*"));
        });
    }

    @Test
    void legacyConversionSkipsUnrecognizedMemberships() {
        when(jdbc.queryForObject(contains("information_schema.columns"), eq(Integer.class))).thenReturn(1);
        when(jdbc.queryForObject(contains("LOWER(TRIM(vip))"), eq(Long.class))).thenReturn(1L);
        context.withPropertyValues("partjava.migration.legacy-vip=true").run(ctx -> {
            assertThat(ctx).hasSingleBean(DatabaseMigrationConfig.class);
            verify(jdbc).queryForObject(contains("LOWER(TRIM(vip))"), eq(Long.class));
            verify(jdbc, never()).update(startsWith("UPDATE users"));
            verify(jdbc, never()).execute(startsWith("ALTER TABLE users MODIFY COLUMN vip"));
        });
    }

    @Test
    void explicitConversionOnlyTouchesRecognizedLegacyValues() {
        when(jdbc.queryForObject(contains("information_schema.columns"), eq(Integer.class))).thenReturn(1);
        when(jdbc.queryForObject(contains("LOWER(TRIM(vip))"), eq(Long.class))).thenReturn(0L);
        context.withPropertyValues("partjava.migration.legacy-vip=true").run(ctx -> {
            assertThat(ctx).hasSingleBean(DatabaseMigrationConfig.class);
            verify(jdbc).update("UPDATE users SET vip = '0' WHERE vip IS NULL OR LOWER(TRIM(vip)) = 'free'");
            verify(jdbc).execute(startsWith("ALTER TABLE users MODIFY COLUMN vip"));
        });
    }

    @Test
    void readOnlyAlwaysOverridesExplicitConversion() {
        context.withPropertyValues("partjava.migration.legacy-vip=true", "spring.datasource.hikari.read-only=true")
                .run(ctx -> {
                    assertThat(ctx).hasSingleBean(DatabaseMigrationConfig.class);
                    verify(jdbc).afterPropertiesSet();
                    verifyNoMoreInteractions(jdbc);
                });
    }
}
